import express from 'express'
import dotenv from 'dotenv' 
import cors from 'cors' 
import authRouter from './routers/auth.router';
import servicesRouter from './routers/services.router';
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
    console.log(req.method, req.url, JSON.stringify(req.body));
    next();
});

app.use("/auth", authRouter);
app.use("/services", servicesRouter);
app.listen(3000, () => {
    console.log("Server Running on port 3000");
})