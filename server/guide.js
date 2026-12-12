const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// The starter kit is served by the API so only students who submitted a profile can open it.
export const starterKit = schoolName => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Study Abroad Starter Kit | Higher Path by ReckonIT Edu</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#173634;background:#f1f8f7;line-height:1.55}
    main{max-width:42rem;margin:0 auto;padding:2rem 1.25rem 3rem}
    .wordmark{display:flex;gap:.75rem;align-items:center;color:inherit;text-decoration:none;font-weight:700}
    .wordmark small{display:block;font-weight:400;font-size:.8rem}
    h1{font-size:1.75rem;margin:1.5rem 0 .5rem}
    li{margin:.6rem 0}
    .partner{color:#4a6765;font-size:.9rem}
    @media print{body{background:#fff}}
  </style>
</head>
<body>
  <main>
    <a href="/" class="wordmark"><img src="/reckonitedu-logo.jpeg" width="44" height="44" alt=""><span>Higher Path<small>by ReckonIT Edu</small></span></a>
    <h1>Study Abroad Starter Kit</h1>
    ${schoolName ? `<p class="partner">In association with ${escape(schoolName)}</p>` : ''}
    <p>Use this checklist to plan your next conversation with your family, school, or counsellor.</p>
    <ol>
      <li><strong>Choose two or three destinations.</strong> Compare course options, teaching language, and distance from home.</li>
      <li><strong>Check entry requirements.</strong> Save each university’s course page and note the required school subjects, grades, language tests, and application deadlines.</li>
      <li><strong>Make a first budget.</strong> List tuition, housing, food, travel, insurance, and other fees. Note scholarship deadlines separately.</li>
      <li><strong>Organise your records.</strong> Keep copies of school marksheets and check how your school issues transcripts and references.</li>
      <li><strong>Make a timeline.</strong> Work backwards from your preferred intake to plan for testing, applications, and funding decisions.</li>
      <li><strong>Prepare for counselling.</strong> Bring your course shortlist, rough budget, and three questions you want answered.</li>
    </ol>
    <p>Use your browser’s Print option to save a PDF copy.</p>
  </main>
</body>
</html>`;
