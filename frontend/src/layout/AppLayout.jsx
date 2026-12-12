import { useEffect } from "react";
import { Outlet } from "react-router";
import Navbar from "../components/Navbar";
import { connectSocket } from "../socket";
import { getToken } from "../auth";

const AppLayout = () => {
  useEffect(() => { connectSocket(getToken()); }, []);
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-8 max-sm:px-4"><Outlet /></main>
    </>
  );
};

export default AppLayout;
