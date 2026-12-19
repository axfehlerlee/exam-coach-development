export class PracticeInputError extends Error {}

// Free text selects a study action for the submitted question. Replies use only
// authored choices, the answer key and catalog keywords.
function studyIntent(input) {
  if (input.message === undefined) return input.intent ?? "basis";
  if (typeof input.message !== "string") throw new PracticeInputError("질문을 글자로 입력해 주세요.");
  const message = input.message.trim();
  if (!message || Array.from(message).length > 300 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/u.test(message)) {
    throw new PracticeInputError("질문은 1 ~ 300자로 입력해 주세요.");
  }
  if (/복습|기억|암기|외우|외워|외울|키워드|다시\s*(풀|보)|기억법|회상|recall|review/iu.test(message)) return "recall";
  if (/틀[렸린리]|오답|비교|차이|내가?\s*(고른|선택|답)|헷갈|wrong|compare/iu.test(message)) return "compare";
  if (/정답|근거|왜|해설|답(?!변)|이유|answer|basis|why/iu.test(message)) return "basis";
  return null;
}

export function createPracticeService(catalog) {
  function read(setNo, subject) {
    if (!Number.isInteger(setNo) || typeof subject !== "string") {
      throw new PracticeInputError("세트와 과목을 선택해 주세요.");
    }
    const questions = catalog.questions(setNo, subject);
    if (!questions.length) throw new PracticeInputError("등록된 세트와 과목을 선택해 주세요.");
    return { setNo, subject, source: catalog.source, questions };
  }

  function grade({ setNo, subject, answers }) {
    const { questions } = read(setNo, subject);
    if (!answers || typeof answers !== "object" || Array.isArray(answers) ||
        Object.keys(answers).length !== questions.length ||
        questions.some(q => !Object.hasOwn(answers, q.id) || !Number.isInteger(answers[q.id]) ||
          answers[q.id] < 1 || answers[q.id] > q.choices.length)) {
      throw new PracticeInputError("세트의 모든 문항에 보기를 하나씩 골라 주세요.");
    }
    const graded = catalog.grade(setNo, subject, answers);
    if (!graded) throw new PracticeInputError("답안을 다시 확인해 주세요.");
    return graded;
  }

  return {
    read,
    grade,
    summary() {
      const groups = catalog.groups();
      return { groups, total: groups.reduce((total, g) => total + g.count, 0) };
    },
    coach(input) {
      const { setNo, subject, questionId } = input;
      const { results } = grade(input);
      const result = results.find(item => item.id === questionId);
      if (!result) throw new PracticeInputError("이 세트에서 풀이한 문항을 골라 주세요.");
      const intent = studyIntent(input);
      if (intent === null) {
        return {
          supported: false,
          text: "이 문항의 정답 보기, 내가 고른 보기와의 차이, 복습 키워드를 함께 볼 수 있어요. ‘왜 틀렸어?’ 또는 ‘복습 키워드 알려줘’처럼 물어봐 주세요.",
          source: null,
          searchTerms: [],
        };
      }
      const question = read(setNo, subject).questions.find(item => item.id === questionId);
      const answerChoices = result.acceptedAnswers.map(n => n + "번 「" + question.choices[n - 1] + "」").join(" 또는 ");
      const chosen = result.selected + "번 「" + question.choices[result.selected - 1] + "」";
      let text;
      if (intent === "basis") {
        text = questionId + " 문항 「" + question.prompt + "」\n자체 제작 문항의 정답표는 " + answerChoices +
          "입니다. 이 문항에 등록된 개념은 ‘" + result.concept + "’입니다.";
      } else if (intent === "compare") {
        text = questionId + "에서 고른 보기는 " + chosen + "입니다. " +
          (result.correct ? "이 보기는 정답표에 포함돼 있어요." : "정답표의 보기는 " + answerChoices + "입니다.") +
          "\n질문의 조건에서 두드러지는 단어를 찾아 ‘" + result.concept + "’ 개념과 연결해 보세요.";
      } else if (intent === "recall") {
        text = questionId + " 복습 · " + result.concept + "\n문항에 등록된 키워드 " +
          question.keywords.join(" · ") + "를 보고, 보기를 가린 채 「" + question.prompt + "」에 답해 보세요.";
      } else {
        throw new PracticeInputError("문항에서 사용할 피드백을 골라 주세요.");
      }
      if(result.explanation && intent!=="recall") text+="\n"+result.explanation+" · "+result.reference;
      return { supported: true, text, source: catalog.source, searchTerms: [question.id, result.concept, ...question.keywords] };
    },
  };
}
