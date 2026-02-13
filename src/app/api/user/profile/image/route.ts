import { NextRequest, NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getClientPromise } from "@/lib/mongodb";
import { verify, JwtPayload } from "jsonwebtoken";
import { User } from "@/types/auth";

const JWT_SECRET = process.env.JWT_SECRET as string;

function verifyToken(token: string): JwtPayload {
  return verify(token, JWT_SECRET) as JwtPayload;
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file || !file.type.startsWith("image/")) {
      return NextResponse.json(
        { message: "Only image files allowed" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const fileName =
      crypto.randomBytes(16).toString("hex") +
      path.extname(file.name);

    const uploadPath = path.join(
      process.cwd(),
      "public/uploads",
      fileName
    );

    await writeFile(uploadPath, buffer);

    const client = await getClientPromise();
    const db = client.db("wad-01");

    await db.collection<User>("user").updateOne(
      { email: decoded.email },
      { $set: { profileImage: `/uploads/${fileName}` } }
    );

    return NextResponse.json({
      message: "Upload successful",
      imageUrl: `/uploads/${fileName}`,
    });
  } catch {
    return NextResponse.json(
      { message: "Upload failed" },
      { status: 500 }
    );
  }
}
