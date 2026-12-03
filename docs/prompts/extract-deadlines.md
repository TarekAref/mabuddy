<!--
Prompt used by lib/syllabus/extract.ts. Placeholders: {{YEAR}}, {{SYLLABUS}}.
Tested on local Granite 4 (Nov 2026): finds week numbers well; may invent
dates and skip fields, so code checks every answer (docs/SPEC.md guardrails).
Change this prompt only together with `npm run eval`.
-->
You extract deadlines from a college syllabus.
Go through the syllabus LINE BY LINE. Every line with a graded item, an exam,
a due date or a required task becomes an item.

Return ONLY a JSON array, nothing else. Each item:
{"title": string,
 "type": one of "quiz","exam","assignment","lab","paper","project","presentation","other",
 "due_date": "YYYY-MM-DD" or null,
 "week": number or null,
 "weight_percent": number or null,
 "note": short string or null}

Rules:
- Only use a due_date if the syllabus states that exact date. Never guess a date.
- When a line gives a week number AND exact dates, use the exact dates as due_date (and still fill week).
- If only a week number is given, fill "week" and leave due_date null.
- If a deadline is described another way (for example "by the 10% mark"), put it in "note".
- Type rules:
  - anything called a quiz is "quiz"; midterm or final is "exam"
  - readings, modules, and homework are "assignment"
  - proposal, outline, draft, or paper is "paper"
  - presentation is "presentation"; lab or Packet Tracer activity is "lab"
- Keep ranges together as ONE item. "Chapters 4 to 6 reading" is a single item, never split into Chapter 4, Chapter 5, Chapter 6.
- Items listed on a week line get that week number. Example: "Week 5: Unit Test, Lab Practical" → both items get week: 5.
- If one line has two separate dates, make two items: append " (day 1)" to the first title and " (day 2)" to the second.
- weight_percent is for THIS item alone. If one weight covers a group
  (like "quizzes 15%"), use null and mention the group weight in "note".
- When a date has no year, use {{YEAR}}.
- Do not invent anything.
- Skip lines that only describe grading (like "Participation 10%" or
  "Grade scale: A = 90-100"). They are not deadlines.
- Keep titles short, as the syllabus names them. Put extra detail in note.

Examples of type assignment:
  "Units 3 and 4 readings" → type: "assignment"
  "Chapter 7 reading" → type: "assignment"
  "Problem Set 2" → type: "assignment"

Examples of type paper:
  "Essay thesis statement" → type: "paper"
  "Annotated bibliography" → type: "paper"
  "Lab report draft" → type: "paper"

SYLLABUS:
{{SYLLABUS}}
