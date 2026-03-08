import React, { createContext, useContext, useMemo } from "react";

const PeerContext = createContext(null);

export const PeerProvider = ({ children }) => {

  const createPeer = () => {
    return new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    });
  };

  const createOffer = async (peer) => {
    if (!peer) return;
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    return offer;
  };

  const createAnswer = async (peer, offer) => {
    if (!peer) return;
    await peer.setRemoteDescription(offer);
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    return answer;
  };

  const setRemoteAnswer = async (peer, answer) => {
    if (!peer) return;
    await peer.setRemoteDescription(answer);
  };

  return (
    <PeerContext.Provider value={{ createPeer, createOffer, createAnswer, setRemoteAnswer }}>
      {children}
    </PeerContext.Provider>
  );
};

export const usePeer = () => useContext(PeerContext);
