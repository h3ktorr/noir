"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export const addPost = async (
  _prevState: { success: boolean; error: boolean } | undefined,
  formData: FormData,
) => {
  const { userId } = await auth();

  if (!userId) return { success: false, error: true };

  const desc = formData.get("desc");

  const img = formData.get("img") as string;
  const video = formData.get("video") as string;
  const imgHeight = Number(formData.get("imgHeight"));

  if (!desc && !img && !video) {
    return { success: false, error: true };
  }

  const Post = z.object({
    desc: z.string().max(280),
  });

  const validatedFields = Post.safeParse({ desc });

  if (!validatedFields.success) {
    return { success: false, error: true };
  }

  // Read optional location information.
  const locationName = formData.get("locationName");
  const locationAddress = formData.get("locationAddress");
  const latitudeValue = formData.get("locationLatitude");
  const longitudeValue = formData.get("locationLongitude");

  const hasLocation = [
    locationName,
    locationAddress,
    latitudeValue,
    longitudeValue,
  ].some((value) => value !== null && value !== "");

  let locationData = {
    locationName: null as string | null,
    locationAddress: null as string | null,
    locationLatitude: null as number | null,
    locationLongitude: null as number | null,
  };

  if (hasLocation) {
    if (
      typeof locationName !== "string" ||
      typeof locationAddress !== "string" ||
      typeof latitudeValue !== "string" ||
      typeof longitudeValue !== "string"
    ) {
      return { success: false, error: true };
    }

    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);

    if (
      !locationName.trim() ||
      !locationAddress.trim() ||
      locationName.length > 100 ||
      locationAddress.length > 250 ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return { success: false, error: true };
    }

    locationData = {
      locationName: locationName.trim(),
      locationAddress: locationAddress.trim(),
      locationLatitude: latitude,
      locationLongitude: longitude,
    };
  }

  try {
    await prisma.post.create({
      data: {
        ...validatedFields.data,
        userId,
        img,
        imgHeight,
        video,
        ...locationData,
      },
    });

    revalidatePath("/");

    return { success: true, error: false };
  } catch (error) {
    console.log(error);
    return { success: false, error: true };
  }
};
