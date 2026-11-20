import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { extractDeadlines } from "@/lib/syllabus/extract";
import { applyWeeklyRule, checkWeekMismatch } from "@/lib/syllabus/weeks";
import type { WeeklyRule } from "@/lib/syllabus/weeks";

export const dynamic = "force-dynamic";

interface RequestBody {
  text: string;
  startDate: string;
  endDate: string;
  dueWeekday: number; // 0 = Sunday … 6 = Saturday
  dueTime: string; // "HH:MM"
  year?: number; // year for undated items; defaults to current year
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { text, startDate, endDate, dueWeekday, dueTime, year } = body;

  if (!text || !startDate || !endDate) {
    return NextResponse.json(
      { error: "text, startDate and endDate are required" },
      { status: 400 }
    );
  }

  try {
    const { deadlines, warnings } = await extractDeadlines(text, year);

    const rule: WeeklyRule = {
      startDate,
      endDate,
      dueWeekday: dueWeekday ?? 0,
      dueTime: dueTime ?? "23:59",
    };

    let withDates = applyWeeklyRule(deadlines, rule);

    const mismatchWarning = checkWeekMismatch(withDates, startDate, endDate);
    if (mismatchWarning) {
      warnings.push(mismatchWarning);
      // Mark every weekly-rule item needs_review when weeks are suspect
      withDates = withDates.map((d) =>
        d.source === "weekly-rule" ? { ...d, needs_review: true } : d
      );
    }

    return NextResponse.json({ deadlines: withDates, warnings });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error during extraction";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
