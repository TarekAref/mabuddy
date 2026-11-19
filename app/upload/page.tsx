export default function UploadPage() {
  return (
    <main className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">Upload your syllabus</h1>

      <div className="flex flex-col gap-6">
        <div>
          <label htmlFor="syllabus-file" className="block text-sm font-medium mb-1">
            Upload a PDF
          </label>
          <input
            id="syllabus-file"
            type="file"
            accept=".pdf"
            className="block w-full text-sm text-gray-700 border border-gray-300 rounded p-2"
          />
        </div>

        <div>
          <label htmlFor="syllabus-text" className="block text-sm font-medium mb-1">
            Or paste syllabus text
          </label>
          <textarea
            id="syllabus-text"
            rows={10}
            className="block w-full text-sm border border-gray-300 rounded p-2 resize-y"
            placeholder="Paste the full syllabus text here…"
          />
        </div>
      </div>
    </main>
  );
}
