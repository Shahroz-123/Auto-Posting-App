import { prisma } from "@/lib/prisma";

export async function ensurePersonalWorkspace(
  userId: number,
  userName: string,
  userEmail: string
) {
  const memberships = await prisma.companyMember.findMany({
    where: { userId },
    include: { company: true },
    orderBy: { createdAt: "asc" },
  });

  if (memberships.length > 0) {
    return memberships[0].company;
  }

  const normalizedName = userName.trim() || userEmail.split("@")[0];
  const initials =
    normalizedName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 4) || "ME";

  return prisma.company.create({
    data: {
      name: `${normalizedName}'s Workspace`,
      industry: "General",
      initials,
      members: {
        create: {
          userId,
          role: "Owner",
        },
      },
    },
  });
}

