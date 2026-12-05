/*
 * PURPOSE:
 * Express application bootstrap, HTTP security header configuration, CORS policy enforcement,
 * route mounting, and centralized error handling.
 *
 * FLOW:
 * Application Entry & Middleware Flow
 *
 * RESPONSIBILITY:
 * Mounts Helmet security headers, CORS origin whitelisting, API routes, and global error handling.
 */

import express from "express";
import helmet from "helmet";
import cors from "cors";

import authRoutes from "./routes/admin/auth.routes.js";
import adminDeveloperRoutes from "./routes/admin/developer.routes.js";
import adminProjectRoutes from "./routes/admin/project.routes.js";
import adminMediaRoutes from "./routes/admin/media.routes.js";
import adminLeadRoutes from "./routes/admin/lead.routes.js";
import adminVisitRoutes from "./routes/admin/visit.routes.js";
import adminPushSubscriptionRoutes from "./routes/admin/push-subscription.routes.js";
import adminImportRoutes from "./routes/admin/import.routes.js";
import adminContactRoutes from "./routes/admin/contact.routes.js";
import adminFirmProfileRoutes from "./routes/admin/firm-profile.routes.js";
import adminRentalRoutes from "./routes/admin/rental.routes.js";
import adminDashboardRoutes from "./routes/admin/dashboard.routes.js";
import {
  locationRouter as adminLocationRouter,
  locationsRouter as adminLocationsRouter,
} from "./routes/admin/location.routes.js";
import {
  configurationRouter,
  projectRouter as projectConfigurationRouter,
} from "./routes/admin/configuration.routes.js";
import developerRoutes from "./routes/public/developer.routes.js";
import projectRoutes from "./routes/public/project.routes.js";
import searchRoutes from "./routes/public/search.routes.js";
import { projectAmenityRouter } from "./routes/admin/amenity.routes.js";
import { projectHighlightRouter } from "./routes/admin/highlight.routes.js";
import siteRoutes from "./routes/public/site.routes.js";
import leadRoutes from "./routes/public/lead.routes.js";
import rentalRoutes from "./routes/public/rental.routes.js";
import seoRoutes from "./routes/public/seo.routes.js";
import {
  CACHE_POLICY_PRIVATE,
  CACHE_POLICY_NOT_FOUND,
  CACHE_POLICY_ERROR,
} from "./constants/cache.js";

const app = express();

/*
 * Reverse Proxy Trust:
 * Trust the first reverse-proxy hop (Render / Vercel edge) so req.ip reflects the true client IP
 * for express-rate-limit rather than collapsing all users into a single proxy IP bucket.
 */
const trustProxyHops = Number(process.env.TRUST_PROXY ?? 1);
app.set("trust proxy", Number.isSafeInteger(trustProxyHops) && trustProxyHops >= 0 ? trustProxyHops : 1);

/*
 * Security Headers (Helmet):
 * Applies baseline security headers (X-Content-Type-Options: nosniff, Referrer-Policy, X-Frame-Options: SAMEORIGIN).
 * - contentSecurityPolicy is disabled at the API boundary because this is a JSON REST service, not an HTML server.
 * - crossOriginResourcePolicy is set to 'cross-origin' to permit frontend consumption across different origins/ports.
 * - HSTS is only active in production to avoid forcing HTTPS on local HTTP development servers.
 */
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts: process.env.NODE_ENV === "production" ? undefined : false,
  }),
);

/*
 * Cross-Origin Resource Sharing (CORS):
 * Restricts browser-initiated requests to authorized frontend origins.
 * - Checks environment-defined ALLOWED_ORIGINS / CORS_ORIGIN / FRONTEND_URL / CLIENT_URL.
 * - Always trusts official production custom domains (https://www.virtual2reality.in, https://virtual2reality.in).
 * - Always trusts the project Vercel domains (https://virtual-reality-iiew.vercel.app and preview deployment subdomains).
 * - In development: permits standard Vite local development origins (localhost / 127.0.0.1 on any port).
 * - Supports preflight caching (24h) and standard methods/headers used by public and admin API clients.
 */
function getStaticAllowedOrigins(): Set<string> {
  const defaultOrigins = [
    "https://www.virtual2reality.in",
    "https://virtual2reality.in",
    "https://virtual-reality-iiew.vercel.app",
    "http://localhost:5173",
    "http://localhost:4173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:4173",
    "http://127.0.0.1:3000",
  ];

  const envOrigins =
    process.env.ALLOWED_ORIGINS ||
    process.env.CORS_ORIGIN ||
    process.env.FRONTEND_URL ||
    process.env.CLIENT_URL;

  const parsedEnv = envOrigins
    ? envOrigins
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    : [];

  return new Set([...defaultOrigins, ...parsedEnv]);
}

function isOriginAllowed(origin: string): boolean {
  const staticOrigins = getStaticAllowedOrigins();
  if (staticOrigins.has(origin)) {
    return true;
  }

  const isDev = process.env.NODE_ENV !== "production";
  const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (isDev && isLocalhost) {
    return true;
  }

  // Allow project-specific Vercel preview & production deployments
  const isVercelProjectDeployment =
    /^https:\/\/virtual-reality-iiew(-[a-z0-9-]+)*\.vercel\.app$/i.test(origin);
  if (isVercelProjectDeployment) {
    return true;
  }

  return false;
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (e.g. server-to-server, curl, Postman, health probes) where origin is undefined
      if (!origin) {
        callback(null, true);
        return;
      }

      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        // Disallow origin by omitting CORS headers (clean browser-side blocking without 500 crashes)
        callback(null, false);
      }
    },
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
    ],
    maxAge: 86400,
  }),
);


/**
 * Unauthenticated lightweight health check endpoint for cloud orchestrators, liveness, and readiness probes.
 */
app.get(["/health", "/api/health"], (_req: express.Request, res: express.Response) => {
  res.setHeader("Cache-Control", CACHE_POLICY_ERROR);
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/developers", projectRoutes);
app.use("/api/developers", developerRoutes);
app.use("/api/search", searchRoutes);
//console.log("SEARCH ROUTES REGISTERED");
app.use("/api/site", siteRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/rentals", rentalRoutes);

// Enforce private, non-cacheable headers across all administrative routes
app.use("/api/admin", (_req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.setHeader("Cache-Control", CACHE_POLICY_PRIVATE);
  next();
});

app.use("/api/admin/auth", authRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/admin/developers", adminDeveloperRoutes);
app.use("/api/admin/projects/:projectId/configurations", projectConfigurationRouter);
app.use("/api/admin/projects/:projectId/amenities", projectAmenityRouter);
app.use("/api/admin/projects/:projectId/highlights", projectHighlightRouter);
app.use("/api/admin/projects", adminProjectRoutes);
app.use("/api/admin/configurations", configurationRouter);
app.use("/api/admin/media", adminMediaRoutes);
app.use("/api/admin/leads", adminLeadRoutes);
app.use("/api/admin/visits", adminVisitRoutes);
app.use("/api/admin/rentals", adminRentalRoutes);
app.use("/api/admin/location", adminLocationRouter);
app.use("/api/admin/locations", adminLocationsRouter);
app.use("/api/admin/push-subscriptions", adminPushSubscriptionRoutes);
app.use("/api/admin/import", adminImportRoutes);
app.use("/api/admin/contact", adminContactRoutes);
app.use("/api/admin/firm-profile", adminFirmProfileRoutes);

// Public SEO and search engine directives router (registered after all /api/* routes)
app.use(seoRoutes);

app.use((error: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const isAdmin = Boolean(
    req.originalUrl?.startsWith("/api/admin") ||
    req.baseUrl?.startsWith("/api/admin")
  );

  if (isAdmin) {
    // Admin route errors must remain private and un-cacheable
    res.setHeader("Cache-Control", CACHE_POLICY_PRIVATE);
  } else if (
    req.method === "GET" &&
    (error?.code === "PROJECT_NOT_FOUND" || error?.code === "DEVELOPER_NOT_FOUND") &&
    (req.originalUrl?.startsWith("/api/developers") || req.baseUrl?.startsWith("/api/developers"))
  ) {
    // Explicitly handled public entity 404s on GET get the short 60s edge cache policy
    res.setHeader("Cache-Control", CACHE_POLICY_NOT_FOUND);
  } else {
    // All other error responses (400, generic 404, 500, write failures) must never be cached
    res.setHeader("Cache-Control", CACHE_POLICY_ERROR);
  }

  if (error?.code === "PROJECT_NOT_FOUND") {
    res.status(404).json({
      error: {
        code: "PROJECT_NOT_FOUND",
        message: "Project not found",
      },
    });
    return;
  }

  if (error?.code === "INVALID_PROJECT_PARAMS") {
    res.status(400).json({
      error: {
        code: "INVALID_PROJECT_PARAMS",
        message: "Invalid project route parameters",
      },
    });
    return;
  }

  if (error?.code === "DEVELOPER_NOT_FOUND") {
    res.status(404).json({
      error: {
        code: "DEVELOPER_NOT_FOUND",
        message: "Developer not found",
      },
    });
    return;
  }

  if (error?.code === "INVALID_DEVELOPER_PARAMS") {
    res.status(400).json({
      error: {
        code: "INVALID_DEVELOPER_PARAMS",
        message: "Invalid developer route parameters",
      },
    });
    return;
  }

  if (error?.code === "AUTHENTICATION_FAILED") {
    res.status(401).json({
      error: {
        code: "AUTHENTICATION_FAILED",
        message: "Invalid email or password",
      },
    });
    return;
  }

  if (error?.code === "INVALID_RESET_TOKEN") {
    res.status(400).json({
      error: {
        code: "INVALID_RESET_TOKEN",
        message: "Invalid or expired password reset token",
      },
    });
    return;
  }

  if (error?.code === "INVALID_AUTH_REQUEST") {
    res.status(400).json({
      error: {
        code: "INVALID_AUTH_REQUEST",
        message: error.message,
      },
    });
    return;
  }

  if (error?.code === "AUTHENTICATION_REQUIRED") {
    res.status(401).json({
      error: {
        code: "AUTHENTICATION_REQUIRED",
        message: "Authentication required",
      },
    });
    return;
  }

  if (error?.code === "FORBIDDEN") {
    res.status(403).json({
      error: {
        code: "FORBIDDEN",
        message: error.message || "Founder privileges required",
      },
    });
    return;
  }

  if (error?.code === "ADMIN_EXISTS") {
    res.status(409).json({
      error: {
        code: "ADMIN_EXISTS",
        message: error.message || "An admin with this email already exists",
      },
    });
    return;
  }

  if (error?.code === "ADMIN_NOT_FOUND") {
    res.status(404).json({
      error: {
        code: "ADMIN_NOT_FOUND",
        message: error.message || "Administrator not found",
      },
    });
    return;
  }

  if (error?.code === "ADMIN_CANNOT_DISABLE_SELF") {
    res.status(400).json({
      error: {
        code: "ADMIN_CANNOT_DISABLE_SELF",
        message: error.message || "Administrators cannot deactivate their own account",
      },
    });
    return;
  }

  if (error?.code === "ADMIN_LAST_ACTIVE_ACCOUNT") {
    res.status(400).json({
      error: {
        code: "ADMIN_LAST_ACTIVE_ACCOUNT",
        message: error.message || "Cannot deactivate the last active administrator account",
      },
    });
    return;
  }

  if (error?.code === "INVALID_CREDENTIALS") {
    res.status(400).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: error.message || "Invalid credentials provided",
      },
    });
    return;
  }

  if (error?.code === "INVALID_AUTH_REQUEST") {
    res.status(400).json({
      error: {
        code: "INVALID_AUTH_REQUEST",
        message: error.message || "Invalid authentication request",
      },
    });
    return;
  }

  if (error?.code === "DEVELOPER_SLUG_EXISTS") {
    res.status(409).json({
      error: {
        code: "DEVELOPER_SLUG_EXISTS",
        message: "Developer slug already exists",
      },
    });
    return;
  }

  if (error?.code === "INVALID_DEVELOPER_REQUEST") {
    res.status(400).json({
      error: {
        code: "INVALID_DEVELOPER_REQUEST",
        message: error.message,
      },
    });
    return;
  }

  if (error?.code === "PROJECT_SLUG_EXISTS") {
    res.status(409).json({
      error: {
        code: "PROJECT_SLUG_EXISTS",
        message: "Project slug already exists",
      },
    });
    return;
  }

  if (error?.code === "INVALID_PROJECT_REQUEST") {
    res.status(400).json({
      error: {
        code: "INVALID_PROJECT_REQUEST",
        message: error.message,
      },
    });
    return;
  }

  if (error?.code === "AMENITY_NOT_FOUND") {
    res.status(404).json({
      error: {
        code: "AMENITY_NOT_FOUND",
        message: "Amenity not found",
      },
    });
    return;
  }

  if (error?.code === "CONFIGURATION_NOT_FOUND") {
    res.status(404).json({
      error: {
        code: "CONFIGURATION_NOT_FOUND",
        message: "Configuration not found",
      },
    });
    return;
  }

  if (error?.code === "INVALID_CONFIGURATION_REQUEST") {
    res.status(400).json({
      error: {
        code: "INVALID_CONFIGURATION_REQUEST",
        message: error.message,
      },
    });
    return;
  }

  if (error?.code === "INVALID_MEDIA_OWNER") {
    res.status(400).json({
      error: {
        code: "INVALID_MEDIA_OWNER",
        message: error.message || "Media ownership does not match its context",
      },
    });
    return;
  }

  if (error?.code === "INVALID_MEDIA_REQUEST") {
    res.status(400).json({
      error: {
        code: "INVALID_MEDIA_REQUEST",
        message: error.message,
      },
    });
    return;
  }

  if (error?.code === "MEDIA_NOT_FOUND") {
    res.status(404).json({
      error: {
        code: "MEDIA_NOT_FOUND",
        message: "Media not found",
      },
    });
    return;
  }

  if (error?.code === "MEDIA_STORAGE_NOT_CONFIGURED") {
    res.status(500).json({
      error: {
        code: "MEDIA_STORAGE_NOT_CONFIGURED",
        message: "Media storage is not configured",
      },
    });
    return;
  }

  if (error?.code === "MEDIA_STORAGE_ERROR") {
    res.status(502).json({
      error: {
        code: "MEDIA_STORAGE_ERROR",
        message: "Media storage operation failed",
      },
    });
    return;
  }

  if (error?.code === "LIMIT_FILE_SIZE") {
    res.status(400).json({
      error: {
        code: "MEDIA_FILE_TOO_LARGE",
        message: "Media file exceeds the allowed size",
      },
    });
    return;
  }

  if (error?.code === "DEVELOPER_NOT_FOUND") {
    res.status(404).json({
      error: {
        code: "DEVELOPER_NOT_FOUND",
        message: "Developer not found",
      },
    });
    return;
  }

  if (error?.code === "DEVELOPER_PROJECT_MISMATCH") {
    res.status(400).json({
      error: {
        code: "DEVELOPER_PROJECT_MISMATCH",
        message: "Project does not belong to the specified developer",
      },
    });
    return;
  }

  if (error?.code === "CONFIGURATION_PROJECT_MISMATCH") {
    res.status(400).json({
      error: {
        code: "CONFIGURATION_PROJECT_MISMATCH",
        message: "Configuration does not belong to the specified project",
      },
    });
    return;
  }

  if (error?.code === "LEAD_NOT_FOUND") {
    res.status(404).json({
      error: { code: "LEAD_NOT_FOUND", message: "Lead not found" },
    });
    return;
  }

  if (error?.code === "INVALID_LEAD_REQUEST") {
    res.status(400).json({
      error: { code: "INVALID_LEAD_REQUEST", message: error.message },
    });
    return;
  }

  if (error?.code === "PUSH_SUBSCRIPTION_OWNERSHIP_CONFLICT") {
    res.status(409).json({
      error: { code: "PUSH_SUBSCRIPTION_OWNERSHIP_CONFLICT", message: "Push subscription is already registered" },
    });
    return;
  }

  if (error?.code === "INVALID_PUSH_SUBSCRIPTION") {
    res.status(400).json({
      error: { code: "INVALID_PUSH_SUBSCRIPTION", message: error.message || "Invalid push subscription" },
    });
    return;
  }

  if (error?.code === "PUSH_SERVICE_NOT_CONFIGURED") {
    res.status(503).json({
      error: { code: "PUSH_SERVICE_NOT_CONFIGURED", message: error.message || "Push notification service is not configured" },
    });
    return;
  }

  if (error?.code === "INVALID_IMPORT_REQUEST") {
    res.status(400).json({
      error: { code: "INVALID_IMPORT_REQUEST", message: error.message },
    });
    return;
  }

  if (error?.code === "INVALID_CONTACT_REQUEST") {
    res.status(400).json({
      error: { code: "INVALID_CONTACT_REQUEST", message: error.message },
    });
    return;
  }

  if (error?.code === "INVALID_FIRM_PROFILE_REQUEST") {
    res.status(400).json({
      error: { code: "INVALID_FIRM_PROFILE_REQUEST", message: error.message },
    });
    return;
  }

  if (error?.code === "IMPORT_ANALYZE_FAILED") {
    res.status(502).json({
      error: { code: "IMPORT_ANALYZE_FAILED", message: "Unable to analyze this page" },
    });
    return;
  }

  if (error?.code === "SEARCH_QUERY_REQUIRED" || error?.code === "SEARCH_QUERY_TOO_LONG") {
    res.status(400).json({
      error: {
        code: error.code,
        message: error.message,
      },
    });
    return;
  }


  if (error?.code === "RENTAL_ENQUIRY_NOT_FOUND") {
    res.status(404).json({
      error: { code: "RENTAL_ENQUIRY_NOT_FOUND", message: "Rental enquiry not found" },
    });
    return;
  }

  if (error?.code === "RENTAL_PROPERTY_NOT_FOUND") {
    res.status(404).json({
      error: { code: "RENTAL_PROPERTY_NOT_FOUND", message: "Rental property not found" },
    });
    return;
  }

  if (error?.code === "INVALID_RENTAL_REQUEST") {
    res.status(400).json({
      error: { code: "INVALID_RENTAL_REQUEST", message: error.message },
    });
    return;
  }

  if (error?.code === "INVALID_LOCATION_REQUEST") {
    res.status(400).json({
      error: { code: "INVALID_LOCATION_REQUEST", message: error.message },
    });
    return;
  }

  console.error(error);
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Internal server error",
    },
  });
});

export default app;
