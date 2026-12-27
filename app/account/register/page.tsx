"use client";

import { Suspense } from "react";
import AuthForm from "@/components/store/AuthForm";

export default function RegisterPage() {
  return (
    <Suspense>
      <AuthForm mode="register" />
    </Suspense>
  );
}
