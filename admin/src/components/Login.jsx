import React, { useState } from "react";
import { BackendURL } from "../App";
import axios from 'axios'
import { toast } from "react-toastify";

const Login = ({setToken}) => {

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    const onSubmitHandler = async (e) =>{
        try {
            e.preventDefault();
            const response = await axios.post(BackendURL + '/api/user/admin',{email,password})

            if (response.data.success) {
                await setToken(response.data.token)
            }else{
                toast.error(response.data.message)
            }
        } catch (error) {
            console.log(error);
            toast.error(error.message)
        }
    }

  return (
    <div className=" min-h-screen w-full flex items-center justify-center">
      <div className="bg-white shadow-md rounded-lg px-8 py-6 max-w-md">
        <h1 className="text-2xl font-bold mb-4">Admin Panel</h1>
        <form onSubmit={onSubmitHandler}>
          <div className="mb-3 min-w-72">
            <p className="text-sm font-medium text-gray-700 mb-2">Email Address</p>
            <input onChange={(e)=>setEmail(e.target.value)} value={email} className="rounded-md px-3 py-2 w-full border border-gray-300 outline-none" type="email" placeholder="your@gmail.com" required />
          </div>
          <div className="mb-3 min-w-72">
            <p className="text-sm font-medium text-gray-700 mb-2">Password</p>
            <input onChange={(e)=>setPassword(e.target.value)} value={password} className="rounded-md px-3 py-2 w-full border border-gray-300 outline-none" type="password" placeholder="Enter Your password" required />
          </div>
          <button className="mt-2 w-full px-4 py-2 text-black border border-gray-700 bg-white hover:text-white hover:bg-black transition-all rounded-md duration-300" type="submit">Login</button>
        </form>
      </div>
    </div>
  );
};

export default Login;
