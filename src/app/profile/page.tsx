"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type User = {
  _id: string;
  email: string;
  username: string;
  firstname: string;
  lastname: string;
  profileImage?: string;
};

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/user/profile")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Unauthorized");
        }
        return res.json();
      })
      .then((data) => {
        setUser(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Loading...</p>;

  if (!user) return <p>Unauthorized</p>;

  return (
    <div style={{ padding: "40px" }}>
      <h1>Profile</h1>

      <div style={{ marginTop: "20px" }}>
        {user.profileImage && (
          <Image
            src={user.profileImage}
            alt="Profile Image"
            width={150}
            height={150}
            style={{ borderRadius: "50%" }}
          />
        )}
      </div>

      <div style={{ marginTop: "20px" }}>
        <p><strong>Username:</strong> {user.username}</p>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>First Name:</strong> {user.firstname}</p>
        <p><strong>Last Name:</strong> {user.lastname}</p>
        <p><strong>User ID:</strong> {user._id}</p>
      </div>

      <div style={{ marginTop: "30px" }}>
        <a href="/api/auth/logout">
          <button>Logout</button>
        </a>
      </div>
    </div>
  );
}
