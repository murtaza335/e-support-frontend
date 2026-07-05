
// imports
import { z } from "zod";
import { responseWithoutDataSchema } from "~/lib/responseSchema";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
// schema imports 
import { generateCodesResponseSchema, loginResponseSchema } from "~/types/responseTypes/authResponses";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { cookies } from "next/headers";
import { TRPCError } from "@trpc/server";
import { loginWithCodeResponseSchema } from "~/types/responseTypes/authResponses";


// the auth router
// this router handles all the authentication related operations
export const authRouter = createTRPCRouter({


  // login
  // login: publicProcedure
  //   .input(z.object({ email: z.string().email(), password: z.string() }))
  //   .mutation(async ({ input }) => {
  //     const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
  //     console.log("web login")
  //     // const validated = await fetchAndValidate(
  //     //   fetch(`${BASE_URL}/web/login`, {
  //     //     method: "POST",
  //     //     headers: {
  //     //       'Content-Type': 'application/json',
  //     //     },
  //     //     body: JSON.stringify(input),
  //     //   }),
  //     //   loginResponseSchema
  //     // );

  //     // console.log("login response: ", validated)


  //     // return validated;

  //     const response = await fetch(`${BASE_URL}/web/login`, {
  //     method: "POST",
  //     headers: {
  //       "Content-Type": "application/json",

  //     },
  //     credentials : "include",
  //     body: JSON.stringify(input),
  //   });

  //   const data = await response.json();

  //   console.log("status:", response.status);
  //   console.log("login response:", data);

  //   if (!response.ok) {
  //     throw new Error(data?.message || "Login failed");
  //   }

  //   const cookieStore = await cookies();
  //   const setCookieHeaders =
  //     typeof response.headers.getSetCookie === 'function'
  //       ? response.headers.getSetCookie()
  //       : (() => {
  //           const singleHeader = response.headers.get('set-cookie');
  //           return singleHeader ? [singleHeader] : [];
  //         })();

  //   if (setCookieHeaders.length > 0) {
  //     console.log('Raw Set-Cookie headers from Express backend:', setCookieHeaders);

  //     const parsedCookiesArray = setCookieParser.parse(
  //       setCookieParser.splitCookiesString(setCookieHeaders.join(','))
  //     );

  //     const targetCookie = parsedCookiesArray.find((c) => c.name === 'refreshToken');
  //     console.log('target cookie object after parsing:', targetCookie);

  //     if (targetCookie) {
  //       cookieStore.set({
  //         name: targetCookie.name,
  //         value: targetCookie.value,
  //         httpOnly: targetCookie.httpOnly ?? true,
  //         secure: process.env.NODE_ENV === 'production',
  //         sameSite: 'lax',
  //         path: targetCookie.path || '/',
  //         maxAge: targetCookie.maxAge,
  //       });
  //     }
  //   }

  //   return data;

  //   }),

  // logout: publicProcedure.mutation(async ({ ctx }) => {
  //   console.log("=== LOGOUT START ===");
  //   console.log("cookieHeader:", ctx.cookieHeader);

  //   const logoutResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/web/logout`, {
  //     method: 'POST',
  //     headers: { Cookie: ctx.cookieHeader },
  //   }).catch((err) => {
  //     console.error("Express logout fetch failed:", err);
  //     return null;
  //   });

  //   console.log("Express logout status:", logoutResponse?.status);
  //   console.log("Express logout ok:", logoutResponse?.ok);

  //   const cookieStore = await cookies();
  //   console.log("Cookies BEFORE clear:", cookieStore.getAll());

  //   cookieStore.set('accessToken', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0, expires: new Date(0) });
  //   cookieStore.set('refreshToken', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0, expires: new Date(0) });
  //   cookieStore.set('userRole', '', { httpOnly: false, sameSite: 'lax', path: '/', maxAge: 0, expires: new Date(0) }); // ← different

  //   console.log("Cookies AFTER clear:", cookieStore.getAll());
  //   console.log("=== LOGOUT END ===");

  //   return { success: true, message: 'Logged out successfully' };
  // }),

  // requsting the access token 
  // server: change query → mutation
  refresh: publicProcedure.mutation(async ({ ctx }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;

    const res = await fetch(`${BASE_URL}/web/refresh`, {
      method: "POST",
      headers: {
        Cookie: ctx.cookieHeader,
      },
    });

    // console.log("respponse of refresh: ", res);
    if (!res.ok) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "Refresh failed" });
    }

    // ✅ Forward Set-Cookie headers from Express back to the browser
    const setCookieHeaders = res.headers.getSetCookie();
    const cookieStore = await cookies();

    for (const cookie of setCookieHeaders) {
      const [nameValue, ...attributes] = cookie.split(";").map(s => s.trim());
      const [name, value] = nameValue!.split("=");

      const maxAge = attributes.find(a => a.toLowerCase().startsWith("max-age"))?.split("=")[1];
      const path = attributes.find(a => a.toLowerCase().startsWith("path"))?.split("=")[1];
      const httpOnly = attributes.some(a => a.toLowerCase() === "httponly");
      const secure = attributes.some(a => a.toLowerCase() === "secure");
      const sameSite = attributes.find(a => a.toLowerCase().startsWith("samesite"))?.split("=")[1] as "lax" | "strict" | "none" | undefined;

      cookieStore.set(name!, value!, {
        ...(maxAge && { maxAge: parseInt(maxAge) }),
        ...(path && { path }),
        httpOnly,
        secure,
        sameSite,
      });
    }

    const json = await res.json() as unknown;
    return loginResponseSchema.parse(json);
  }),

  // this is to complete the profile of a user
  // this is called when a user signs in for the first time
  completeProfile: publicProcedure
    .input(z.object(
      {
        email: z.string().email(),
        firstName: z.string(),
        lastName: z.string(),
        phone: z.string(),
        locationId: z.string(),
        department: z.string(),
        designation: z.string(),
        officeNumber: z.string(),
        picUrl: z.string().optional(),
      }
    ))
    .mutation(async ({ ctx, input }) => {

      const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;

      const res = await fetch(`${BASE_URL}/addProfile`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      });
      const json = await res.json() as unknown;
      // console.log(json);
      const validated = responseWithoutDataSchema.parse(json);
      // console.log("validated response of complete profile", validated);
      return validated;
    }),

  // this is to complete the profile for the staff member
  completeProfileStaff: publicProcedure
    .input(z.object(
      {
        firstName: z.string(),
        lastName: z.string(),
        email: z.string().email(),
        phone: z.string(),
        role: z.string(),
        teamId: z.string(),
        picUrl: z.string().optional(),
      }))
    .mutation(async ({ ctx, input }) => {
      const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
      const res = await fetch(`${BASE_URL}/addProfileStaff`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.text();
        console.error('Backend error:', err);
        throw new Error(`Failed to submit profile: ${res.status}`);
      }
      const json = await res.json() as unknown;
      const validated = responseWithoutDataSchema.parse(json);
      // console.log("validated response of complete profile staff", validated);
      return validated;
    }),

  // this is to approve a user
  // calling this when the admin approves a user (from the admin dashboard)
  approveUser: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
      const res = await fetch(`${BASE_URL}/approve-user/${input.id}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
        },
      });
      const json = await res.json() as unknown;
      // console.log("raw response of approve user", json);
      const validated = responseWithoutDataSchema.parse(json);
      // console.log("validated response of approve user", validated);
      return validated;
    }),


  // this is to login if the user forgots his password and uses the previously generated codes at the time of profile completion
  loginWithCode: publicProcedure
    .input(z.object({ code: z.string(), email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
      const res = await fetch(`${BASE_URL}/login-with-code`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code: input.code, email: input.email }),
        credentials: "include",
      });
      const json = await res.json() as unknown;
      // console.log("raw response of login with code", json);
      const validated = loginWithCodeResponseSchema.parse(json);
      // console.log("validated response of login with code", validated);
      return validated;
    }),


  // this is to update the password after the user logs in with the code
  updatePassword: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        newPassword: z.string().min(8),
        resetToken: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
      const res = await fetch(`${BASE_URL}/update-password`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
        credentials: "include",
      });
      const json = await res.json() as unknown;
      // console.log("raw response of update password", json);
      const validated = responseWithoutDataSchema.parse(json);
      // console.log("validated response of update password", validated);
      return validated;
    }),

  // this is to check if the user exists and is approved
  // calling it when the user signs in
  // this will redirect the user to the appropriate page based on the response
  // loginCheck: publicProcedure.query(async ({ ctx }) => {
  //   const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
  //   const res = await fetch(`${BASE_URL}/login-check`, {
  //     headers: {
  //       Authorization: `Bearer ${ctx.token}`,
  //     },
  //   });

  //   const json = await res.json() as unknown;
  //   console.log('loginCheck raw response:', json); // Add this for debugging
  //   const validated = loginCheckResponseSchema.parse(json);
  //   // console.log('loginCheck response:', validated);
  //   return validated;
  // }),


  // this is to generate codes for the user (when the user completes and submits his profile )
  generateCodes: publicProcedure.mutation(async ({ ctx }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
    // const res = await fetch(`${BASE_URL}/generate-codes`, {
    //   method: "POST",
    //   headers: {
    //     Authorization: `Bearer ${ctx.token}`,
    //   },
    // });

    // const json = await res.json() as unknown;
    // console.log('generateCodes raw response:', json); // Add this for debugging
    // const validated = generateCodesResponseSchema.parse(json);
    // // console.log('generateCodes response:', validated);
    // return validated;

    const validated = await fetchAndValidate(
      fetch(`${BASE_URL}/generate-codes`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
        },
      }),
      generateCodesResponseSchema
    );
    return validated;
  }),
});

