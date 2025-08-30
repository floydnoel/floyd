/**
 * Create a tool-aware prompt that helps the AI understand it should use tools
 */

export function enhanceUserPrompt(userInput) {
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

Please use these specific commands to gather information about the project:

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

Execute ONLY these commands (skip any that fail), then provide a comprehensive analysis based on the actual output.`;
  }

  // Check if user is asking to find something
  if (userInput.toLowerCase().includes('find') || userInput.toLowerCase().includes('search')) {
    return `${userInput}

Use grep, find, or ls commands to search for what the user is looking for. Execute the commands in bash code blocks.`;
  }

  return userInput;
}
