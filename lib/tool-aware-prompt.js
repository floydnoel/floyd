/**
 * Create a tool-aware prompt that helps the AI understand it should use tools
 */

export function enhanceUserPrompt(userInput) {
  // For "fix lint" type requests
  if (userInput.toLowerCase().includes('lint') || userInput.toLowerCase().includes('error')) {
    return `${userInput}

To fix lint errors, I need to:
1. First run the lint command to see the actual errors
2. Then read the files with errors
3. Then fix them by writing corrected code

Here's what I'll do:

\`\`\`bash
npm run lint
\`\`\`

After seeing the errors, I'll read and fix each file.`;
  }

  // Check if user is asking about the codebase/repo
  const repoQuestions = [
    'tell me about',
    'what is this',
    'explain this',
    'describe the',
    'show me',
    'analyze',
    'repo',
    'project',
    'codebase',
    'directory',
    'files',
  ];

  const isRepoQuestion = repoQuestions.some((phrase) => userInput.toLowerCase().includes(phrase));

  if (isRepoQuestion) {
    return `${userInput}

I'll explore this project by running these commands:

\`\`\`bash
ls -la
\`\`\`

\`\`\`bash
cat package.json
\`\`\`

\`\`\`bash
cat README.md
\`\`\`

\`\`\`bash
git status
\`\`\`

These commands will ACTUALLY EXECUTE and show me the real files and content.`;
  }

  // Check if user is asking to implement/add/create a feature
  const implementKeywords = [
    'add',
    'implement',
    'create',
    'build',
    'make',
    'write',
    'develop',
    'feature',
    'enhancement',
    'fix',
    'update',
    'modify',
    'change',
  ];
  const isImplementationRequest = implementKeywords.some((keyword) =>
    userInput.toLowerCase().includes(keyword)
  );

  if (isImplementationRequest) {
    return `${userInput}

I'll complete this task by:
1. First exploring the code with bash commands
2. Then writing the actual implementation

I'll start by examining the relevant files:

\`\`\`bash
ls lib/
\`\`\`

Then I'll read any relevant files and implement the changes.`;
  }

  // Check if user is asking to find something
  if (userInput.toLowerCase().includes('find') || userInput.toLowerCase().includes('search')) {
    return `${userInput}

I'll search for this using bash commands:

\`\`\`bash
grep -r "${userInput.split(' ').slice(-1)[0]}" .
\`\`\`

These commands will execute and show real results.`;
  }

  // For any other request, add a general reminder
  return `${userInput}

Note: I can execute bash commands by wrapping them in \`\`\`bash blocks. They will run automatically and show real output.`;
}
