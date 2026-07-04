import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import { ImageItem, User, Session, PrivacyType, ExpirationType } from "./src/types";

const app = express();
const PORT = 3000;

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL || "https://nabqmkealhbwswlldukw.supabase.co";
const supabaseKey = process.env.SUPABASE_KEY || "sb_publishable_xEOXwtci-8t49KlMvS3ODw_pWhlzAya";
const supabase = createClient(supabaseUrl, supabaseKey);

// Helper: Format friendly remote sync note
function getSupabaseNote(errMessage?: string) {
  if (!errMessage) return "Unknown remote status";
  if (errMessage.includes("fetch failed") || errMessage.includes("ENOTFOUND") || errMessage.includes("getaddrinfo")) {
    return "Remote Supabase instance offline or unreachable (using local database vault)";
  }
  return errMessage;
}

// Helper: Synchronize newly registered user to Supabase
async function saveUserToSupabase(user: User) {
  try {
    const { error } = await supabase.from("prism_users").upsert({
      id: user.id,
      email: user.email,
      username: user.username,
      password: user.password
    });
    if (error) {
      console.log(`[Supabase Sync] Note for @${user.username}: ${getSupabaseNote(error.message)}`);
    } else {
      console.log(`User @${user.username} synchronized successfully with Supabase.`);
    }
  } catch (err: any) {
    console.log(`[Supabase Sync] Note: Remote sync skipped for @${user.username}. Saved securely in local vault.`);
  }
}

// Helper: Synchronize newly uploaded or updated image to Supabase
async function saveImageToSupabase(img: ImageItem) {
  try {
    const { error } = await supabase.from("prism_images").upsert({
      id: img.id,
      name: img.name,
      owner_id: img.ownerId,
      owner_name: img.ownerName,
      base64_data: img.base64Data,
      privacy: img.privacy,
      password: img.password || null,
      expiration: img.expiration,
      expires_at: img.expiresAt || null,
      created_at: img.createdAt,
      views: img.views,
      size: img.size
    });
    if (error) {
      console.log(`[Supabase Sync] Note for "${img.name}": ${getSupabaseNote(error.message)}`);
    } else {
      console.log(`Image "${img.name}" synchronized successfully with Supabase.`);
    }
  } catch (err: any) {
    console.log(`[Supabase Sync] Note: Remote sync skipped for image "${img.name}". Saved securely in local vault.`);
  }
}

// Helper: Delete image from Supabase
async function deleteImageFromSupabase(id: string) {
  try {
    const { error } = await supabase.from("prism_images").delete().eq("id", id);
    if (error) {
      console.log(`[Supabase Sync] Note for deletion of ${id}: ${getSupabaseNote(error.message)}`);
    } else {
      console.log(`Image ID ${id} deleted successfully from Supabase.`);
    }
  } catch (err: any) {
    console.log(`[Supabase Sync] Note: Remote deletion skipped for ${id}.`);
  }
}


// Enable large payloads for base64 image uploads (increased to 50mb to prevent PayloadTooLargeError)
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const DB_PATH = path.join(process.cwd(), "db.json");

interface Database {
  users: User[];
  images: ImageItem[];
  sessions: Session[];
}

// Read database or initialize with sample data
function readDB(): Database {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading database:", err);
  }
  return initializeSampleDB();
}

// Write database to file
function writeDB(data: Database) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing database:", err);
  }
}

// Create sample data so the app can be fully tested immediately
function initializeSampleDB(): Database {
  const sampleUsers: User[] = [
    {
      id: "demo-user-1",
      email: "demo@example.com",
      username: "alex_secure",
      password: "password123", // Pre-populated simple password
    }
  ];

  const sampleImages: ImageItem[] = [
    {
      id: "sample-img-1",
      name: "Misty Mountain Peaks.jpg",
      ownerId: "demo-user-1",
      ownerName: "alex_secure",
      base64Data: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
      privacy: "public",
      expiration: "never",
      createdAt: Date.now() - 3600000 * 2, // 2 hours ago
      views: 42,
      size: "245 KB"
    },
    {
      id: "sample-img-2",
      name: "Cyberpunk Alleyway.png",
      ownerId: "demo-user-1",
      ownerName: "alex_secure",
      base64Data: "https://images.unsplash.com/photo-1515621061946-eff1c2a352bd?auto=format&fit=crop&w=1200&q=80",
      privacy: "password",
      password: "pass", // Password-protected image
      expiration: "never",
      createdAt: Date.now() - 3600000 * 5, // 5 hours ago
      views: 12,
      size: "412 KB"
    },
    {
      id: "sample-img-3",
      name: "Private Project Blueprint.png",
      ownerId: "demo-user-1",
      ownerName: "alex_secure",
      base64Data: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80",
      privacy: "private",
      expiration: "never",
      createdAt: Date.now() - 3600000 * 24, // 1 day ago
      views: 3,
      size: "189 KB"
    }
  ];

  const db: Database = {
    users: sampleUsers,
    images: sampleImages,
    sessions: []
  };

  writeDB(db);
  return db;
}

// Clean up expired images
function cleanExpiredImages(db: Database): boolean {
  const now = Date.now();
  let modified = false;
  
  db.images = db.images.filter(img => {
    if (img.expiresAt && now > img.expiresAt) {
      modified = true;
      console.log(`Self-destructed image: ${img.name} (${img.id}) due to expiration.`);
      deleteImageFromSupabase(img.id);
      return false; // Remove expired image
    }
    return true;
  });

  if (modified) {
    writeDB(db);
  }
  return modified;
}

// Authentication Middleware
function authenticateToken(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  const db = readDB();
  const session = db.sessions.find(s => s.token === token);
  
  if (!session) {
    return res.status(403).json({ success: false, message: "Invalid or expired session" });
  }

  const user = db.users.find(u => u.id === session.userId);
  if (!user) {
    return res.status(403).json({ success: false, message: "User not found" });
  }

  (req as any).user = user;
  next();
}

// --- API ENDPOINTS ---

// 1. Auth: Sign up
app.post("/api/auth/signup", (req, res) => {
  const { email, username, password } = req.body;

  if (!email || !username || !password) {
    return res.status(400).json({ success: false, message: "All fields are required" });
  }

  const db = readDB();
  
  if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ success: false, message: "An account with this email already exists" });
  }

  if (db.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    return res.status(400).json({ success: false, message: "Username is already taken" });
  }

  const newUser: User = {
    id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    email,
    username,
    password
  };

  db.users.push(newUser);

  // Auto-login after signup
  const token = `token-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  db.sessions.push({ token, userId: newUser.id });
  
  writeDB(db);

  // Sync to Supabase
  saveUserToSupabase(newUser);

  // Omit password from response
  const { password: _, ...userWithoutPassword } = newUser;
  res.json({
    success: true,
    message: "Registration successful!",
    data: {
      user: userWithoutPassword,
      token
    }
  });
});

// 2. Auth: Login
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Email and password are required" });
  }

  const db = readDB();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

  if (!user) {
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }

  // Generate session token
  const token = `token-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  db.sessions.push({ token, userId: user.id });
  writeDB(db);

  // Sync login details to Supabase
  saveUserToSupabase(user);

  const { password: _, ...userWithoutPassword } = user;
  res.json({
    success: true,
    message: "Logged in successfully!",
    data: {
      user: userWithoutPassword,
      token
    }
  });
});

// 3. Auth: Forgot password (Simulated direct reset for testing)
app.post("/api/auth/forgot-password", (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword) {
    return res.status(400).json({ success: false, message: "Email and new password are required" });
  }

  const db = readDB();
  const userIndex = db.users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());

  if (userIndex === -1) {
    return res.status(404).json({ success: false, message: "No user found with this email" });
  }

  db.users[userIndex].password = newPassword;
  writeDB(db);

  // Sync password update to Supabase
  saveUserToSupabase(db.users[userIndex]);

  res.json({
    success: true,
    message: "Password reset successful! You can now log in with your new password."
  });
});

// 4. Get current user profile
app.get("/api/auth/me", authenticateToken, (req, res) => {
  const user = (req as any).user;
  const { password: _, ...userWithoutPassword } = user;
  res.json({ success: true, data: userWithoutPassword });
});

// 5. Upload Image
app.post("/api/images/upload", authenticateToken, (req, res) => {
  const { name, base64Data, privacy, password, expiration, size } = req.body;
  const user = (req as any).user;

  if (!name || !base64Data) {
    return res.status(400).json({ success: false, message: "Image name and image data are required" });
  }

  const db = readDB();

  // Calculate expiration time in ms
  let expiresAt: number | undefined = undefined;
  const now = Date.now();
  if (expiration === "5m") {
    expiresAt = now + 5 * 60 * 1000;
  } else if (expiration === "1h") {
    expiresAt = now + 60 * 60 * 1000;
  } else if (expiration === "24h") {
    expiresAt = now + 24 * 60 * 60 * 1000;
  }

  const newImage: ImageItem = {
    id: `img-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    name,
    ownerId: user.id,
    ownerName: user.username,
    base64Data,
    privacy: privacy as PrivacyType,
    password: privacy === "password" ? password : undefined,
    expiration: expiration as ExpirationType,
    expiresAt,
    createdAt: now,
    views: 0,
    size: size || "N/A"
  };

  db.images.unshift(newImage);
  writeDB(db);

  // Sync to Supabase
  saveImageToSupabase(newImage);

  // Omit private credentials on response
  const { password: _, ...imageResponse } = newImage;
  res.json({
    success: true,
    message: "Image uploaded and secured successfully!",
    data: imageResponse
  });
});

// 6. Get all images uploaded by the authenticated user
app.get("/api/images/my-images", authenticateToken, (req, res) => {
  const user = (req as any).user;
  const db = readDB();
  
  // Clean expired first to ensure accurate state
  cleanExpiredImages(db);

  const userImages = db.images
    .filter(img => img.ownerId === user.id)
    .map(({ password: _, ...img }) => img); // Hide password

  res.json({ success: true, data: userImages });
});

// 7. Get shared public image metadata (without actual image data if password protected)
app.get("/api/images/public/:id", (req, res) => {
  const { id } = req.params;
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  const db = readDB();
  cleanExpiredImages(db);

  const img = db.images.find(i => i.id === id);

  if (!img) {
    return res.status(404).json({ success: false, message: "This image does not exist or has expired / self-destructed." });
  }

  // Check if current requester is the owner
  let isOwner = false;
  if (token) {
    const session = db.sessions.find(s => s.token === token);
    if (session && session.userId === img.ownerId) {
      isOwner = true;
    }
  }

  // Privacy Rule Enforcement:
  // - Private: Only the owner can view
  if (img.privacy === "private" && !isOwner) {
    return res.status(403).json({ success: false, message: "This image is private and can only be viewed by its owner." });
  }

  // - Password-protected: Anyone can view, but they must input password first.
  // We send a minimal placeholder indicating password is required, omitting base64Data to protect privacy.
  if (img.privacy === "password" && !isOwner) {
    return res.json({
      success: true,
      data: {
        id: img.id,
        name: img.name,
        ownerId: img.ownerId,
        ownerName: img.ownerName,
        privacy: img.privacy,
        isLocked: true, // Custom flag indicating it is locked
        expiration: img.expiration,
        expiresAt: img.expiresAt,
        createdAt: img.createdAt,
        views: img.views,
        size: img.size
      }
    });
  }

  // Increment view counter on successful, authorized read (once per fetch)
  img.views += 1;
  writeDB(db);

  // Sync updated views to Supabase
  saveImageToSupabase(img);

  const { password: _, ...safeImg } = img;
  res.json({
    success: true,
    data: {
      ...safeImg,
      isLocked: false
    }
  });
});

// 8. Unlock password-protected image
app.post("/api/images/verify-password/:id", (req, res) => {
  const { id } = req.params;
  const { password } = req.body;

  const db = readDB();
  cleanExpiredImages(db);

  const img = db.images.find(i => i.id === id);

  if (!img) {
    return res.status(404).json({ success: false, message: "Image not found or has expired." });
  }

  if (img.privacy !== "password") {
    return res.status(400).json({ success: false, message: "This image is not password protected." });
  }

  if (img.password !== password) {
    return res.status(401).json({ success: false, message: "Incorrect password. Access denied." });
  }

  // On successful validation, increment view count and return the actual image data
  img.views += 1;
  writeDB(db);

  // Sync updated views to Supabase
  saveImageToSupabase(img);

  const { password: _, ...safeImg } = img;
  res.json({
    success: true,
    message: "Password verified! Access granted.",
    data: {
      ...safeImg,
      isLocked: false
    }
  });
});

// 9. Update privacy settings of an image
app.patch("/api/images/update-privacy/:id", authenticateToken, (req, res) => {
  const { id } = req.params;
  const { privacy, password, expiration } = req.body;
  const user = (req as any).user;

  const db = readDB();
  const imgIndex = db.images.findIndex(i => i.id === id);

  if (imgIndex === -1) {
    return res.status(404).json({ success: false, message: "Image not found" });
  }

  const img = db.images[imgIndex];

  if (img.ownerId !== user.id) {
    return res.status(403).json({ success: false, message: "You are not authorized to edit this image" });
  }

  // Update fields
  if (privacy) {
    img.privacy = privacy as PrivacyType;
    img.password = privacy === "password" ? password : undefined;
  }

  if (expiration) {
    img.expiration = expiration as ExpirationType;
    if (expiration === "never") {
      img.expiresAt = undefined;
    } else {
      const now = Date.now();
      if (expiration === "5m") {
        img.expiresAt = now + 5 * 60 * 1000;
      } else if (expiration === "1h") {
        img.expiresAt = now + 60 * 60 * 1000;
      } else if (expiration === "24h") {
        img.expiresAt = now + 24 * 60 * 60 * 1000;
      }
    }
  }

  writeDB(db);

  const { password: _, ...safeImg } = img;
  res.json({
    success: true,
    message: "Privacy settings updated successfully!",
    data: safeImg
  });
});

// 10. Delete an image
app.delete("/api/images/delete/:id", authenticateToken, (req, res) => {
  const { id } = req.params;
  const user = (req as any).user;

  const db = readDB();
  const imgIndex = db.images.findIndex(i => i.id === id);

  if (imgIndex === -1) {
    return res.status(404).json({ success: false, message: "Image not found or already deleted" });
  }

  if (db.images[imgIndex].ownerId !== user.id) {
    return res.status(403).json({ success: false, message: "You are not authorized to delete this image" });
  }

  const deletedImage = db.images[imgIndex];
  db.images.splice(imgIndex, 1);
  writeDB(db);

  // Sync deletion to Supabase
  deleteImageFromSupabase(deletedImage.id);

  res.json({
    success: true,
    message: "Image safely deleted and wiped from database."
  });
});


// Startup synchronization from Supabase to local memory database cache
async function syncFromSupabaseOnStartup() {
  console.log("Checking remote Supabase synchronization...");
  try {
    const { data: usersData, error: usersError } = await supabase.from("prism_users").select("*");
    const { data: imagesData, error: imagesError } = await supabase.from("prism_images").select("*");

    if (usersError || imagesError) {
      console.log(`[Supabase Sync] Notice: Remote Supabase tables unreachable or offline (${getSupabaseNote(usersError?.message || imagesError?.message)}). Operating seamlessly with local storage vault.`);
      return;
    }

    const db = readDB();
    let modified = false;

    if (usersData && usersData.length > 0) {
      for (const u of usersData) {
        if (!db.users.some(existing => existing.id === u.id)) {
          db.users.push({
            id: u.id,
            email: u.email,
            username: u.username,
            password: u.password
          });
          modified = true;
        }
      }
    }

    if (imagesData && imagesData.length > 0) {
      for (const i of imagesData) {
        if (!db.images.some(existing => existing.id === i.id)) {
          db.images.push({
            id: i.id,
            name: i.name,
            ownerId: i.owner_id,
            ownerName: i.owner_name,
            base64Data: i.base64_data,
            privacy: i.privacy,
            password: i.password || undefined,
            expiration: i.expiration,
            expiresAt: i.expires_at ? Number(i.expires_at) : undefined,
            createdAt: Number(i.created_at),
            views: Number(i.views),
            size: i.size
          });
          modified = true;
        }
      }
    }

    if (modified) {
      writeDB(db);
      console.log("Successfully synchronized local cache with Supabase data.");
    } else {
      console.log("Local cache already in sync with Supabase.");
    }
  } catch (err: any) {
    console.log("Remote Supabase sync skipped on boot. Using local storage vault.");
  }
}


// --- INTEGRATING VITE MIDDLEWARE ---

async function startServer() {
  // Ensure unmatched /api/* requests return JSON instead of falling through to Vite SPA html
  app.use("/api/*", (req, res) => {
    res.status(404).json({ success: false, message: "API endpoint not found" });
  });

  // Global error handler for API requests
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith("/api/")) {
      console.log("API handler notice:", err.message || err);
      res.status(500).json({ success: false, message: "Server encountered an error processing the request" });
    } else {
      next(err);
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    // Sync Supabase tables with local database non-blocking in background
    syncFromSupabaseOnStartup();
  });
}

startServer();
