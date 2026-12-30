import { runAllRAGTests } from './ragVerification';

async function main() {
  console.log('====================================================');
  console.log('🚀 Running Production-Grade RAG Verification Suite');
  console.log('====================================================\n');

  try {
    const { results, allPassed } = await runAllRAGTests();

    results.forEach((r, idx) => {
      const statusIcon = r.passed ? '✅' : '❌';
      console.log(`${statusIcon} [${r.testId}] ${r.name}`);
      console.log(`   Details: ${r.details}\n`);
    });

    console.log('----------------------------------------------------');
    if (allPassed) {
      console.log('🎉 ALL 10 RAG VERIFICATION TESTS PASSED SUCCESSFULLY!');
    } else {
      console.error('⚠️ SOME TESTS FAILED.');
    }
    console.log('====================================================\n');
  } catch (err) {
    console.error('Error running test suite:', err);
  }
}

main();
