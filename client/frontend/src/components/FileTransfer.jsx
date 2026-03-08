import React, { useState, useEffect } from "react";
import { useSocket } from "../providers/socket.jsx";

export default function FileTransfer({ roomId }) {
    const { socket } = useSocket();
    const [file, setFile] = useState(null);
    const [receivedFiles, setReceivedFiles] = useState([]);

    useEffect(() => {
        if (!socket) return;

        socket.on("receive-file", (data) => {
            const { fileName, fileType, fileData, sender } = data;
            const blob = new Blob([new Uint8Array(fileData)], { type: fileType });
            const url = URL.createObjectURL(blob);
            setReceivedFiles(prev => [...prev, { fileName, url, sender }]);
        });

        return () => socket.off("receive-file");
    }, [socket]);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const sendFile = () => {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const buffer = e.target.result;
            socket.emit("send-file", {
                roomId,
                fileName: file.name,
                fileType: file.type,
                fileData: buffer,
            });
            setFile(null);
            // Clear input? ref would be better
        };
        reader.readAsArrayBuffer(file);
    };

    return (
        <div className="flex flex-col gap-3 p-4">
            <div className="flex gap-2">
                <input
                    type="file"
                    onChange={handleFileChange}
                    className="block w-full text-sm text-pink-200/70
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-lg file:border-0
                        file:text-sm file:font-semibold
                        file:bg-black/40 file:text-pink-500
                        hover:file:bg-black/60
                        file:border-pink-500/30 file:border
                        cursor-pointer"
                />
                <button
                    onClick={sendFile}
                    disabled={!file}
                    className={`px-4 py-2 rounded-lg font-bold transition-colors shadow-lg ${!file ? 'bg-black/40 text-pink-200/30 cursor-not-allowed border border-pink-500/10' : 'bg-pink-500 hover:bg-pink-600 text-white shadow-pink-500/20'}`}
                >
                    Send
                </button>
            </div>

            {receivedFiles.length > 0 && (
                <div className="mt-2">
                    <h4 className="text-xs font-semibold text-pink-400 uppercase tracking-wider mb-2 text-glow">Received Files</h4>
                    <ul className="space-y-2 max-h-40 overflow-y-auto">
                        {receivedFiles.map((f, i) => (
                            <li key={i} className="bg-black/30 border border-pink-500/20 p-2 rounded flex justify-between items-center text-sm backdrop-blur-sm">
                                <span className="text-pink-100 truncate max-w-[150px]">{f.fileName}</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-pink-200/50">{f.sender}</span>
                                    <a
                                        href={f.url}
                                        download={f.fileName}
                                        className="text-pink-500 hover:text-pink-400 font-medium hover:underline"
                                    >
                                        Download
                                    </a>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
