import express from "express";
import { createServer as createViteServer } from "vite";
import { Server } from "socket.io";
import { createServer } from "http";
import path from "path";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });
  
  const PORT = 3000;

  // Track connected players in memory
  // For simplicity, we just match pairs of players
  let waitingPlayer: { id: string, loadout: string[], character: string } | null = null;
  const games: Record<string, { p1: string, p2: string }> = {};

  io.on("connection", (socket) => {
    console.log("A user connected", socket.id);

    // Give the user their ID
    socket.emit("connected", socket.id);

    socket.on("join_matchmaking", (data) => {
      const loadout = data?.loadout || ['rapid_fire', 'spread_shot', 'splash_lob'];
      const character = data?.character || 'gunslinger';
      console.log(socket.id, "looking for a match with character", character);
      if (waitingPlayer && waitingPlayer.id !== socket.id) {
        // Match found!
        const gameId = waitingPlayer.id + "-" + socket.id;
        const p1 = waitingPlayer;
        const p2 = { id: socket.id, loadout, character };
        games[gameId] = { p1: p1.id, p2: p2.id };
        
        socket.join(gameId);
        io.sockets.sockets.get(p1.id)?.join(gameId);

        // Tell both players the game started
        io.to(p1.id).emit("game_start", { 
            gameId, role: "p1", opponent: p2.id, opponentLoadout: p2.loadout, opponentCharacter: p2.character 
        });
        io.to(p2.id).emit("game_start", { 
            gameId, role: "p2", opponent: p1.id, opponentLoadout: p1.loadout, opponentCharacter: p1.character 
        });

        waitingPlayer = null;
      } else {
        waitingPlayer = { id: socket.id, loadout, character };
        socket.emit("waiting_for_opponent");
      }
    });

    // Relay actions between players
    socket.on("player_state", (data) => {
      if (data.gameId && games[data.gameId]) {
        // Only send to the opponent
        socket.to(data.gameId).emit("opponent_state", data.state);
      }
    });

    socket.on("player_action", (data) => {
      if (data.gameId && games[data.gameId]) {
        socket.to(data.gameId).emit("opponent_action", data.action);
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected", socket.id);
      if (waitingPlayer && waitingPlayer.id === socket.id) {
        waitingPlayer = null;
      }
      
      // End game if player disconnects
      Object.keys(games).forEach(gameId => {
        if (games[gameId].p1 === socket.id || games[gameId].p2 === socket.id) {
          io.to(gameId).emit("player_disconnected");
          delete games[gameId];
        }
      });
    });
  });

  // API route example
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve(__dirname, "dist/index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
