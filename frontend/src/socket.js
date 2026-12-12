import { io } from "socket.io-client";
import { socketUrl } from "./config";

const socket = io(socketUrl, { autoConnect: false });

export const connectSocket = (token) => {
  socket.auth = { token };
  if (!socket.connected) socket.connect();
};
export const disconnectSocket = () => socket.disconnect();

export default socket;
