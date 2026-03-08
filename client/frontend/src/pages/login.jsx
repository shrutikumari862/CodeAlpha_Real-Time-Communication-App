import React, { useState } from "react";
import { useAuth } from "../providers/auth";
import { useNavigate, Link } from "react-router-dom";

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = await login(email, password);
        if (res.success) {
            navigate("/");
        } else {
            setError(res.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center ">
            <div className="card w-full max-w-md justify-center items-center p-6 border-rounded-lg">
                <h2 className="text-5xl font-bold text-center mb-6 text-pink-500 drop-shadow-sm ">Welcome Back</h2>
                {error && <p className="text-red-500 text-center mb-4">{error}</p>}
                <form onSubmit={handleSubmit} className="space-y-8 ">
                    <div>
                        <input
                            type="email"
                            className="input-field text-pink-800 text-lg"
                            placeholder="Enter your email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <input
                            type="password"
                            className="input-field text-lg  text-pink-800"
                            placeholder="Enter password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className="btn-primary w-full py-3 text-lg shadow-pink-500/20 mb-4">Login</button>

                    {/* <div className="relative flex py-2 items-center">
                        <div className="flex-grow border-t border-pink-500/20"></div>
                        <span className="flex-shrink-0 mx-4 text-pink-300/50 text-sm">Or continue with</span>
                        <div className="flex-grow border-t border-pink-500/20"></div>
                    </div> */}

                    {/* <button
                        type="button"
                        onClick={() => alert("Google Sign-In integration requires backend configuration.")}
                        className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-gray-800 font-medium py-3 rounded-lg transition-all shadow-lg"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                        </svg>
                        Sign in with Google
                    </button> */}
                </form>
                <div className="mt-6 text-center  text-pink-800">
                    <p>Don't have an account? <Link to="/register" className="text-pink-500 hover:text-pink-400 font-semibold hover:underline transition-all">Register</Link></p>
                </div>
            </div>
        </div>
    );
}
