require("dotenv").config();
const connectDB = require("./config/db");//adding the database
connectDB();
const express=require ("express");
const app=express();//create server application
app.use(express.json());//middleware used to convert json to js obj

// import route
const playerRoutes = require("./routes/playerroutes");//player route file import karana
app.use("/api/players", playerRoutes);//connect rouetr to server.js
app.get("/",(req,res)=>{res.send("backend running")});//on req of / response is backend running
const matchRoutes = require("./routes/matchroutes");

app.use("/api/matches", matchRoutes);
const PORT=5000;//define a port
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);//port 5000 pe seerver start ho jayega
});
