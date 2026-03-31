const express=require("express");//import express
const router=express.Router();//router object banaya

const { getPlayers,getPlayerById,addPlayer, updatePlayer, deletePlayer } = require("../controllers/playercontroller");//import controller
router.get("/",getPlayers);
router.get("/:id",getPlayerById);
router.post("/",addPlayer);
router.put("/:id",updatePlayer);
router.delete("/:id",deletePlayer);
module.exports=router;//exports the router