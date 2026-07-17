"use server";

import { db } from "@/lib/db";
import { hashPassword, verifyPassword, signToken, verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";
import crypto from "crypto";

export interface AuthResponse {
  success: boolean;
  error?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
  };
}

/**
 * Get current logged in user from session cookie
 */
export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("spicecraft_session")?.value;
    if (!sessionToken) return null;

    const decrypted = verifyToken(sessionToken);
    if (!decrypted) return null;

    const user = await db.user.findUnique({
      where: { id: decrypted.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    return user;
  } catch (err) {
    console.error("[getCurrentUser] Error:", err);
    return null;
  }
}

/**
 * User Registration Action
 */
export async function registerUser(
  formData: { name: string; email: string; password: string; phone?: string }
): Promise<AuthResponse> {
  try {
    const { name, email, password, phone } = formData;
    if (!name || !email || !password) {
      return { success: false, error: "Missing required fields" };
    }

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return { success: false, error: "A user with this email already exists" };
    }

    const { hash, salt } = hashPassword(password);
    const verificationToken = crypto.randomBytes(32).toString("hex");

    const newUser = await db.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        phone: phone || null,
        role: "CUSTOMER",
        passwordHash: hash,
        salt,
        emailVerified: false,
        verificationToken,
      },
    });

    // Simulated email verification log
    console.log(`\n==================================================`);
    console.log(`✉️ [EMAIL DISPATCH] Verification Link for ${newUser.name} (${newUser.email}):`);
    console.log(`👉 http://localhost:3000/verify-email?token=${verificationToken}`);
    console.log(`==================================================\n`);

    return {
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
      },
    };
  } catch (err: any) {
    console.error("[registerUser] Error:", err);
    return { success: false, error: err.message || "Failed to register user" };
  }
}

/**
 * User Login Action
 */
export async function loginUser(
  formData: { email: string; password: string; rememberMe?: boolean }
): Promise<AuthResponse> {
  try {
    const { email, password, rememberMe } = formData;
    if (!email || !password) {
      return { success: false, error: "Missing required fields" };
    }

    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      return { success: false, error: "Invalid email or password" };
    }

    const isValid = verifyPassword(password, user.passwordHash, user.salt);
    if (!isValid) {
      return { success: false, error: "Invalid email or password" };
    }

    // Sign session token
    const token = signToken(
      {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      rememberMe ? 30 : 1 // 30 days or 1 day
    );

    // Save token in cookie
    const cookieStore = await cookies();
    cookieStore.set("spicecraft_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: rememberMe ? 30 * 24 * 60 * 60 : 24 * 60 * 60, // 30 days or 1 day
      path: "/",
    });

    return {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    };
  } catch (err: any) {
    console.error("[loginUser] Error:", err);
    return { success: false, error: err.message || "Failed to authenticate" };
  }
}

/**
 * User Logout Action
 */
export async function logoutUser() {
  const cookieStore = await cookies();
  cookieStore.delete("spicecraft_session");
  return { success: true };
}

/**
 * Email Verification Action
 */
export async function verifyEmail(token: string): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await db.user.findFirst({ where: { verificationToken: token } });
    if (!user) {
      return { success: false, error: "Invalid or expired verification token" };
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null,
      },
    });

    return { success: true };
  } catch (err) {
    console.error("[verifyEmail] Error:", err);
    return { success: false, error: "Failed to verify email" };
  }
}

/**
 * Forgot Password (Request Reset) Action
 */
export async function requestPasswordReset(email: string): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      // Return success to prevent email enumeration
      return { success: true };
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpires,
      },
    });

    console.log(`\n==================================================`);
    console.log(`✉️ [EMAIL DISPATCH] Password Reset Link for ${user.name} (${user.email}):`);
    console.log(`👉 http://localhost:3000/reset-password?token=${resetToken}`);
    console.log(`==================================================\n`);

    return { success: true };
  } catch (err) {
    console.error("[requestPasswordReset] Error:", err);
    return { success: false, error: "Failed to request password reset" };
  }
}

/**
 * Reset Password Action
 */
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await db.user.findFirst({
      where: {
        resetToken: token,
        resetTokenExpires: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      return { success: false, error: "Invalid or expired reset token" };
    }

    const { hash, salt } = hashPassword(newPassword);

    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hash,
        salt,
        resetToken: null,
        resetTokenExpires: null,
      },
    });

    return { success: true };
  } catch (err) {
    console.error("[resetPassword] Error:", err);
    return { success: false, error: "Failed to reset password" };
  }
}

/**
 * Get Saved Addresses for Current User
 */
export async function getUserAddresses() {
  try {
    const user = await getCurrentUser();
    if (!user) return [];

    return await db.address.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("[getUserAddresses] Error:", err);
    return [];
  }
}

/**
 * Add Saved Address
 */
export async function addAddress(data: {
  label: string;
  street: string;
  city: string;
  zipCode: string;
  isDefault?: boolean;
}) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("Unauthorized");

    // If marked as default, clear other default flags first
    if (data.isDefault) {
      await db.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    // Check if this is the first address, if so make it default
    const count = await db.address.count({ where: { userId: user.id } });
    const isDefault = count === 0 ? true : !!data.isDefault;

    const address = await db.address.create({
      data: {
        userId: user.id,
        label: data.label,
        street: data.street,
        city: data.city,
        zipCode: data.zipCode,
        isDefault,
      },
    });

    return { success: true, address };
  } catch (err: any) {
    console.error("[addAddress] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Edit Saved Address
 */
export async function updateAddress(
  id: string,
  data: {
    label: string;
    street: string;
    city: string;
    zipCode: string;
    isDefault?: boolean;
  }
) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("Unauthorized");

    // If marked as default, clear other defaults first
    if (data.isDefault) {
      await db.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const address = await db.address.update({
      where: { id, userId: user.id },
      data: {
        label: data.label,
        street: data.street,
        city: data.city,
        zipCode: data.zipCode,
        isDefault: !!data.isDefault,
      },
    });

    return { success: true, address };
  } catch (err: any) {
    console.error("[updateAddress] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Delete Saved Address
 */
export async function deleteAddress(id: string) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("Unauthorized");

    const addressToDelete = await db.address.findUnique({
      where: { id, userId: user.id },
    });

    if (!addressToDelete) throw new Error("Address not found");

    await db.address.delete({
      where: { id, userId: user.id },
    });

    // If deleted address was default, make another one default
    if (addressToDelete.isDefault) {
      const nextAddress = await db.address.findFirst({
        where: { userId: user.id },
      });
      if (nextAddress) {
        await db.address.update({
          where: { id: nextAddress.id },
          data: { isDefault: true },
        });
      }
    }

    return { success: true };
  } catch (err: any) {
    console.error("[deleteAddress] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Set Default Address
 */
export async function setDefaultAddress(id: string) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("Unauthorized");

    await db.$transaction([
      db.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      }),
      db.address.update({
        where: { id, userId: user.id },
        data: { isDefault: true },
      }),
    ]);

    return { success: true };
  } catch (err: any) {
    console.error("[setDefaultAddress] Error:", err);
    return { success: false, error: err.message };
  }
}
