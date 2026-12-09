"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { oauth2 } from "@/app/auth-client";

export function ConsentButtons({ scope }: { scope: string }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function answer(accept: boolean) {
    setPending(true);
    setFailed(false);
    const { data, error } = await oauth2.consent({ accept, scope });
    if (error || !data?.url) {
      setPending(false);
      setFailed(true);
      return;
    }
    window.location.href = data.url;
  }

  return (
    <>
      {failed && (
        <p role="alert" className="text-ink-muted">
          L&apos;opération a échoué. Réessayez.
        </p>
      )}
      <div className="flex gap-2">
        <Button disabled={pending} onClick={() => answer(true)}>
          Autoriser
        </Button>
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => answer(false)}
        >
          Refuser
        </Button>
      </div>
    </>
  );
}
