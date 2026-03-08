import React, { useState } from "react";
import { useAuth } from "../providers/auth";
import { useNavigate, Link } from "react-router-dom";

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = await register(email, password);
        if (res.success) {
            navigate("/");
        } else {
            setError(res.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="card w-full max-w-md p-8">
                <h2 className="text-5xl font-light text-center mb-6 text-pink-500 drop-shadow-sm">Create Account</h2>
                {error && <p className="text-red-500 text-center mb-4">{error}</p>}
                <form onSubmit={handleSubmit} className="space-y-8">
                    <div>
                        <input
                            type="email"
                            className="input-field  text-pink-800"
                            placeholder="Email Address"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <input
                            type="password"
                            className="input-field  text-pink-800"
                            placeholder="Password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className="btn-primary w-full py-3 text-lg shadow-pink-500/20 mb-4">Sign Up</button>

                   

                    
                </form>
                <div className="mt-6 text-center  text-pink-800">
                    <p>Already have an account? <Link to="/login" className="text-pink-500 hover:text-pink-400 font-semibold hover:underline transition-all">Login</Link></p>
                </div>
            </div>
        </div>
    );
}
