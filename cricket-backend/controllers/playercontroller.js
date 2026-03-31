const players = [
    {
        id: 1,
        name: "Virat Kohli",
        country: "India",
        role: "Batsman",
        runs: 13000
    },
    {
        id: 2,
        name: "Rohit Sharma",
        country: "India",
        role: "Batsman",
        runs: 11000
    },
    {
        id: 3,
        name: "Jasprit Bumrah",
        country: "India",
        role: "Bowler",
        wickets: 350
    }
];

const getPlayers = (req, res) => {
    res.json(players);
};
const getPlayerById = (req, res) => {
    const id = parseInt(req.params.id);//gets id from url mtlb api/player/2 toh 2 is the id

    const player = players.find(p => p.id === id);//finds player based on id

    if (!player) {
        return res.status(404).json({
            message: "Player not found"//agar nahu mila toh send this as response
        });
    }

    res.json(player);//send player as respinse in json format
};
const addPlayer = (req, res) => {
    const newPlayer = req.body;//requesting data from client

    players.push(newPlayer);//player ko add karna

    res.status(201).json({
        message: "Player added successfully",//sends response in json format that player added sucessfully
        player: newPlayer
    });
};
const updatePlayer = (req, res) => {
    const id = parseInt(req.params.id);//check id from url

    const player = players.find(p => p.id === id);//find player by that id

    if (!player) {
        return res.status(404).json({//agar nahi hai toj print this message
            message: "Player not found"
        });
    }

    // update fields
    player.name = req.body.name || player.name;//agar new value ,mili toh use it else keep the old value
    player.country = req.body.country || player.country;

    res.json({
        message: "Player updated successfully",
        player
    });
};
const deletePlayer = (req, res) => {
    const id = parseInt(req.params.id);//find by url id

    const index = players.findIndex(p => p.id === id);//finding the index from id

    if (index === -1) {
        return res.status(404).json({
            message: "Player not found"//if player not there then nothing to
        });
    }

    const deletedPlayer = players.splice(index, 1);//removes one element from array

    res.json({
        message: "Player deleted successfully",
        player: deletedPlayer[0]
    });
};

module.exports = {
    getPlayers,
    getPlayerById,
    addPlayer,
    updatePlayer,
    deletePlayer
};//exporting the modules