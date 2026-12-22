process.on('warning', (warning) => {
    process.env.NODE_NO_WARNINGS = '1';
    if (warning.name !== 'DeprecationWarning') {
        console.warn(warning);
    }
});

const express = require("express");
const dotenv = require("dotenv");
const { sequelize, User } = require("./models");
const userRoutes = require("./routes/userRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const salonRoutes = require("./routes/salonRoutes");
const contactInquiryRoutes = require("./routes/contactInquiryRoutes");
const blogPostRoutes = require("./routes/blogPostRoutes");
const faqRoutes = require("./routes/faqRoutes");
const cartItemRoutes = require("./routes/cartItemRoutes");
const wishlistItemRoutes = require("./routes/wishlistItemRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const orderRoutes = require("./routes/orderRoutes");
const orderItemRoutes = require("./routes/orderItemRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const addressRoutes = require("./routes/addressRoutes");
const setupSwagger = require("./swagger/swagger");
const cors = require("cors");
dotenv.config();

const app = express();

app.use(express.json());
app.use(
    cors({
        origin: "*",
    })
);

let dbInitPromise = null;
const ensureDatabaseReady = async () => {
    if (!sequelize.isDatabaseConfigured) {
        const err = new Error(
            "Database is not configured. Set DATABASE_URL or DB_HOST, DB_NAME, DB_USER, DB_PASSWORD."
        );
        err.statusCode = 503;
        throw err;
    }

    if (!dbInitPromise) {
        dbInitPromise = (async () => {
            await sequelize.authenticate();
            await sequelize.sync();
            const userCount = await User.count().catch(() => 0);
            if (userCount === 0) {
                const seedAll = require("./seedAll");
                await seedAll();
            }
        })().catch((err) => {
            dbInitPromise = null;
            throw err;
        });
    }

    return dbInitPromise;
};

app.get("/", (req, res) => {
    res.json({
        status: "ok",
        message: "Clook API is running",
        databaseConfigured: sequelize.isDatabaseConfigured,
        docs: "/api-docs",
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        databaseConfigured: sequelize.isDatabaseConfigured,
    });
});

app.use("/api", async (req, res, next) => {
    if (require.main === module) {
        return next();
    }
    try {
        await ensureDatabaseReady();
        return next();
    } catch (error) {
        return res.status(error.statusCode || 503).json({
            error: "Database unavailable",
            message: error.message,
        });
    }
});

app.use("/api", userRoutes);
app.use("/api", categoryRoutes);
app.use("/api", productRoutes);
app.use("/api", salonRoutes);
app.use("/api", contactInquiryRoutes);
app.use("/api", blogPostRoutes);
app.use("/api", faqRoutes);
app.use("/api", cartItemRoutes);
app.use("/api", wishlistItemRoutes);
app.use("/api", reviewRoutes);
app.use("/api", orderRoutes);
app.use("/api", orderItemRoutes);
app.use("/api", paymentRoutes);
app.use("/api", addressRoutes);

setupSwagger(app);

app.use((err, req, res, next) => {
    console.error("Unhandled API error:", err);
    if (res.headersSent) return next(err);
    res.status(err.statusCode || 500).json({
        error: "Internal Server Error",
        message: err.message || "Unexpected server error",
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log("PostgreSQL Database connected successfully.");
        await sequelize.sync({ alter: true }).catch((syncErr) => {
            console.warn("Sequelize sync note:", syncErr.message);
        });
        console.log("Database schema synchronized.");

        const seedAll = require("./seedAll");
        await seedAll().catch((seedErr) => {
            console.warn("Seed notice:", seedErr.message);
        });
    } catch (error) {
        console.error("Database connection notice:", error.message);
    }

    const server = app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
        console.log(`API documentation available at http://localhost:${PORT}/api-docs`);
    });

    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`Xatolik: ${PORT}-port allaqachon band. Avvalgi ishlayotgan jarayonni to'xtating.`);
        } else {
            console.error(`Server xatosi:`, err.message);
        }
    });
};

if (require.main === module) {
    startServer();
}

module.exports = app;
