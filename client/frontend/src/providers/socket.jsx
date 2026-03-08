// TodoContext.js
import React, { createContext } from "react";
import { io } from "socket.io-client";
import { useMemo } from "react";
const SocketContext = createContext();
const SocketProvider = ({ children }) => {
 


  const socket = useMemo(
    () =>
      io("http://localhost:3000"),
    [],
  );
  return <SocketContext.Provider value={{socket}}>{children}</SocketContext.Provider>;
};
export { SocketProvider, SocketContext };
export  const useSocket=()=>{
    return React.useContext(SocketContext);
  }
