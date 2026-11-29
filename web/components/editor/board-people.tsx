"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type BoardPerson = {
  id: string;
  name: string;
  email: string | null;
  image: string | null;
  you: boolean;
};

const BoardPeopleContext = createContext<BoardPerson[]>([]);

type AccessPerson = {
  id?: string;
  userId?: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

function displayName(name: string | null | undefined, email: string | null, fallback: string) {
  const trimmed = name?.trim();
  if (trimmed) return trimmed;
  if (email) return email;
  return fallback;
}

export function BoardPeopleProvider({
  docId,
  userId,
  name,
  image,
  children,
}: {
  docId: string;
  userId: string;
  name: string;
  image: string | null;
  children: ReactNode;
}) {
  const [people, setPeople] = useState<BoardPerson[]>(() => [
    {
      id: userId,
      name: displayName(name, null, "You"),
      email: null,
      image,
      you: true,
    },
  ]);

  useEffect(() => {
    let cancelled = false;
    const self: BoardPerson = {
      id: userId,
      name: displayName(name, null, "You"),
      email: null,
      image,
      you: true,
    };
    setPeople([self]);
    void fetch(`/api/documents/${docId}/access`)
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as {
          owner: AccessPerson | null;
          members: AccessPerson[];
        };
      })
      .then((data) => {
        if (cancelled || !data) return;
        const rows: BoardPerson[] = [];
        const add = (person: AccessPerson | null | undefined) => {
          const id = person?.id || person?.userId;
          if (!person || !id || rows.some((row) => row.id === id)) return;
          const you = id === userId;
          rows.push({
            id,
            name: displayName(you ? name : person.name, person.email, you ? "You" : "Someone"),
            email: person.email,
            image: you ? image ?? person.image : person.image,
            you,
          });
        };
        add(data.owner ? { ...data.owner, id: data.owner.id } : null);
        for (const member of data.members ?? []) add(member);
        add({ id: userId, name, email: null, image });
        rows.sort((a, b) => Number(b.you) - Number(a.you));
        setPeople(rows);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [docId, image, name, userId]);

  return <BoardPeopleContext.Provider value={people}>{children}</BoardPeopleContext.Provider>;
}

export function useBoardPeople() {
  return useContext(BoardPeopleContext);
}
