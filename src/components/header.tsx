"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Navigation principale selon le rôle connecté. */
export function Header() {
  const { data } = useSession();
  const role = data?.user?.role;

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:py-0">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Briefcase className="h-5 w-5" />
          JobSearch
        </Link>
        <nav className="flex flex-wrap items-center gap-1 text-sm sm:justify-end">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">Offres</Link>
          </Button>
          {role === "CANDIDATE" && (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/candidate/dashboard">Dashboard</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/candidate/favorites">Favoris</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/candidate/alerts">Alertes</Link>
              </Button>
            </>
          )}
          {role === "RECRUITER" && (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/recruiter/dashboard">Dashboard</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/recruiter/jobs">Mes offres</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/recruiter/applications">Candidatures</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/recruiter/company">Entreprise</Link>
              </Button>
            </>
          )}
          {data?.user ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              Déconnexion
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Connexion</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Inscription</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
