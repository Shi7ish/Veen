import React from "react";
import { NavLink } from "react-router-dom";
import { assets } from "../assets/assets";

const Sidebar = () => {
  return (
    <div className="w-[18%] min-h-screen border-r-2">
      <div className="flex flex-col gap-4 pt-6 pl-[20%] text-[15px]">
        <NavLink className='flex items-center gap-3 border border-gray-300 border-r-0 px-3 py-2 rounded-l' to="/add">
            <img className="w-5 h-5" src={assets.add_icon} alt="" />
            <p className="hidden md:block">Add items</p>
        </NavLink>
        <NavLink className='flex items-center gap-3 border border-gray-300 border-r-0 px-3 py-2 rounded-l' to="/list">
            <img className="w-5 h-5" src={assets.order_icon} alt="" />
            <p className="hidden md:block">List items</p>
        </NavLink>
        <NavLink className='flex items-center gap-3 border border-gray-300 border-r-0 px-3 py-2 rounded-l' to="/orders">
            <img className="w-5 h-5" src={assets.order_icon} alt="" />
            <p className="hidden md:block">Orders</p>
        </NavLink>
        <NavLink className='flex items-center gap-3 border border-gray-300 border-r-0 px-3 py-2 rounded-l' to="/settings">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 16v-2m6-6h2M4 12h2m10.6-5.6l1.4-1.4M6 18l1.4-1.4m0-9.2L6 6m12 12l-1.4-1.4M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <p className="hidden md:block">Settings</p>
        </NavLink>
        <NavLink className='flex items-center gap-3 border border-gray-300 border-r-0 px-3 py-2 rounded-l bg-emerald-50 text-emerald-800' to="/import">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <p className="hidden md:block font-medium">Import Catalog</p>
        </NavLink>
      </div>
    </div>
  );
};

export default Sidebar;
