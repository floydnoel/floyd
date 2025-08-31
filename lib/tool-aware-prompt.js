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

I need to gather information about this project. I'll execute these commands:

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

After running these commands, I'll analyze the actual output to answer your question.`;
  }

  // Check if user is asking to implement/add/create a feature
  const implementKeywords = ['add', 'implement', 'create', 'build', 'make', 'write', 'develop', 'feature', 'enhancement'];
  const isImplementationRequest = implementKeywords.some((keyword) => userInput.toLowerCase().includes(keyword));

  if (isImplementationRequest) {
    return `${userInput}

I'll implement this feature by:
1. First exploring the existing code structure
2. Then writing the actual implementation code
3. Following the project's existing patterns

I'll use bash commands to read files and write new code.`;
  }

  // Check if user is asking to find something
  if (userInput.toLowerCase().includes('find') || userInput.toLowerCase().includes('search')) {
    return `${userInput}

Use grep, find, or ls commands to search for what the user is looking for. Execute the commands in bash code blocks.`;
  }

  return userInput;
}
