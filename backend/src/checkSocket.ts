import { io } from "socket.io-client";

const backendUrl = process.env.BACKEND_URL || "http://localhost:4000";
const origin = process.env.SOCKET_ORIGIN || "http://localhost:5173";

async function checkReady(): Promise<void> {
  const response = await fetch(`${backendUrl}/health/ready`);
  if (!response.ok) {
    throw new Error("Backend no listo: comprueba la conexión Redis en /health/ready.");
  }
}

function checkSocket(): Promise<void> {
  const socket = io(backendUrl, {
    transports: ["websocket"],
    reconnection: false,
    timeout: 5000,
    extraHeaders: { Origin: origin },
  });

  return new Promise((resolve, reject) => {
    socket.once("connect", () => {
      socket.disconnect();
      resolve();
    });
    socket.once("connect_error", (error) => {
      socket.disconnect();
      reject(new Error(
        `Handshake Socket.IO rechazado para ${origin}: ${error.message}. Comprueba ALLOWED_ORIGINS.`,
      ));
    });
  });
}

async function main(): Promise<void> {
  try {
    await checkReady();
    await checkSocket();
    console.log(`Socket.IO disponible en ${backendUrl} para ${origin}.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "No se pudo comprobar Socket.IO.");
    process.exitCode = 1;
  }
}

void main();