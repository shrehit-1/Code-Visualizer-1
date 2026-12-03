import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/site/LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 pt-12">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
