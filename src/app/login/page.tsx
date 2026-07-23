import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const showLocalCredentials = process.env.NODE_ENV !== "production" || process.env.DEMO_MODE === "true";
  async function login(formData: FormData) {
    "use server";
    try {
      await signIn("credentials", { email: formData.get("email"), password: formData.get("password"), redirectTo: "/" });
    } catch (error) {
      if (error instanceof AuthError) redirect("/login?error=1");
      throw error;
    }
  }
  return <div className="page" style={{ maxWidth: 560 }}><div className="page-header"><div><h1 className="page-title">Sign in to StockSignal</h1><p className="page-description">Enter the credentials for your inventory account.</p></div></div><form className="card" action={login}><div className="card-body form-grid">{params.error ? <div className="notice notice-error form-field full" role="alert">The email or password is incorrect.</div> : null}{showLocalCredentials ? <div className="notice notice-info form-field full">Local account: owner@stocksignal.demo / demo-password</div> : null}<div className="form-field full"><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" defaultValue={showLocalCredentials ? "owner@stocksignal.demo" : ""} autoComplete="username" required /></div><div className="form-field full"><label className="label" htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" defaultValue={showLocalCredentials ? "demo-password" : ""} autoComplete="current-password" required /></div><div className="form-actions form-field full"><button className="button button-primary" type="submit">Sign in</button></div></div></form></div>;
}
