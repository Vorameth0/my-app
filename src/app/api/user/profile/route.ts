import { NextRequest, NextResponse } from "next/server";
import { getClientPromise } from "@/lib/mongodb";
import { verify, JwtPayload } from "jsonwebtoken";
import { writeFile } from "fs/promises";
import fs from "fs";
import path from "path";
import crypto from "crypto";

type User = Record<string, unknown>;

const JWT_SECRET = process.env.JWT_SECRET as string;

function verifyToken(token: string): JwtPayload {
  return verify(token, JWT_SECRET) as JwtPayload;
}

const uploadDir = path.join(process.cwd(), "public/uploads");

// ensure uploads folder exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const decoded = verifyToken(token);

    const client = await getClientPromise();
    const db = client.db("wad-01");

    const user = await db
      .collection<User>("user")
      .findOne(
        { email: decoded.email },
        { projection: { password: 0 } }
      );

    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ message: "Invalid token" }, { status: 401 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = req.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const decoded = verifyToken(token);

    const contentType = req.headers.get("content-type") || "";

    const client = await getClientPromise();
    const db = client.db("wad-01");

    let updateData: Record<string, unknown> = {};

    // 📌 ถ้าเป็น formData = มีการ upload รูป
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();

      const firstname = formData.get("firstname") as string;
      const lastname = formData.get("lastname") as string;
      const file = formData.get("image") as File;

      updateData.firstname = firstname;
      updateData.lastname = lastname;

      if (file && file.size > 0) {
        // allow only image
        if (!file.type.startsWith("image/")) {
          return NextResponse.json(
            { message: "Only image files allowed" },
            { status: 400 }
          );
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const randomName = crypto.randomBytes(32).toString("hex");
        const ext = file.name.split(".").pop();

        const filename = `${randomName}.${ext}`;
        const filepath = path.join(uploadDir, filename);

        await writeFile(filepath, buffer);

        updateData.profileImage = `/uploads/${filename}`;
      }
    } else {
      // 📌 กรณี update ชื่ออย่างเดียว
      const body: { firstname?: string; lastname?: string } =
        await req.json();

      updateData.firstname = body.firstname;
      updateData.lastname = body.lastname;
    }

    await db.collection<User>("user").updateOne(
      { email: decoded.email },
      { $set: updateData }
    );

    return NextResponse.json({ message: "Profile updated" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  }
}
