import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { TaskPriority } from "@prisma/client";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const memberships = await prisma.companyMember.findMany({
      where: { userId: session.userId },
      select: { companyId: true },
    });
    const companyIds = memberships.map((m) => m.companyId);

    const tasks = await prisma.task.findMany({
      where: session.role === "ADMIN" ? {} : {
        OR: [
          { assignedToId: session.userId },
          ...(companyIds.length ? [{ companyId: { in: companyIds } }] : []),
        ],
      },
      include: {
        company: true,
        assignedTo: true,
      },
      orderBy: { dueDate: "asc" },
    });
    return NextResponse.json(tasks);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const { companyId, title, priority, dueDate } = body;

    if (session.role !== "ADMIN") {
      const membership = await prisma.companyMember.findUnique({
        where: { userId_companyId: { userId: session.userId, companyId: Number(companyId) } },
      });
      if (!membership) return NextResponse.json({ error: "Forbidden: Workspace access denied." }, { status: 403 });
    }

    const task = await prisma.task.create({
      data: {
        companyId: Number(companyId),
        title,
        priority: (priority?.toUpperCase() as TaskPriority) || TaskPriority.MEDIUM,
        dueDate: new Date(dueDate),
      },
      include: {
        company: true,
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const { id, completed } = body;

    const task = await prisma.task.findUnique({
      where: { id: Number(id) },
      select: { companyId: true, assignedToId: true },
    });
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    if (session.role !== "ADMIN") {
      const membership = await prisma.companyMember.findUnique({
        where: { userId_companyId: { userId: session.userId, companyId: task.companyId } },
      });
      if (!membership && task.assignedToId !== session.userId) {
        return NextResponse.json({ error: "Forbidden: Workspace access denied." }, { status: 403 });
      }
    }

    const updatedTask = await prisma.task.update({
      where: { id: Number(id) },
      data: { completed: Boolean(completed) },
    });

    return NextResponse.json(updatedTask);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Task ID is required" }, { status: 400 });
    }

    const task = await prisma.task.findUnique({
      where: { id: Number(id) },
      select: { companyId: true, assignedToId: true },
    });
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    if (session.role !== "ADMIN") {
      const membership = await prisma.companyMember.findUnique({
        where: { userId_companyId: { userId: session.userId, companyId: task.companyId } },
      });
      if (!membership && task.assignedToId !== session.userId) {
        return NextResponse.json({ error: "Forbidden: Workspace access denied." }, { status: 403 });
      }
    }

    await prisma.task.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({ success: true, message: "Task deleted from database." });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

