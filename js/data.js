const CATEGORIES = [
  { id: "pmo", label: "사업관리(품질관리)", color: "#4f46e5" },
  { id: "Analysis", label: "현행분석", color: "#4f46e5" },
  { id: "Analysis", label: "요구사항 정의·확정", color: "#4f46e5" },
  { id: "Design", label: "목표모델 및 아키텍처 설계", color: "#4f46e5" },
  { id: "uiux", label: "UI/UX 설계", color: "#4f46e5" },
  { id: "DB", label: "DB 설계 및 데이터 전환", color: "#0891b2" },
  { id: "Cloud", label: "클라우드 네이티브 플랫폼 구축", color: "#0891b2" },
  { id: "Development", label: "응용개발-공통·기준정보", color: "#059669" },
  { id: "Development", label: "응용개발-전기전자제품 관리", color: "#059669" },
  { id: "Development", label: "응용개발-폐자동차 관리", color: "#059669" },
  { id: "Development", label: "응용개발-통합포털·관리자", color: "#059669" },
  { id: "Development", label: "응용개발-통계·분석", color: "#059669" },
  { id: "Ai", label: "AI-OCR/RPA/지능형 서비스", color: "#d97706" },
  { id: "Link", label: "대내외 연계", color: "#d97706" },
  { id: "test", label: "시험(테스트)", color: "#dc2626" },
  { id: "transition", label: "이행·운영전환", color: "#dc2626" },
  { id: "Education", label: "교육·기술이전", color: "#dc2626" },
  { id: "Stabilization", label: "안정화 및 완료", color: "#dc2626" },  
];

const DEFAULT_ITEMS = [
  { category: "Analysis", name: "요구사항 정의서 작성", owner: "" },
  { category: "pmo", name: "설계 문서 검토", owner: "" },
  { category: "Development", name: "코드 리뷰 완료", owner: "" },
  { category: "test", name: "테스트 계획 수립", owner: "" },
  { category: "Development", name: "배포 절차 확인", owner: "" },
  { category: "pmo", name: "화면 설계서 검토", owner: "" },
  { category: "uiux", name: "반응형 UI 적용", owner: "" },
  { category: "uiux", name: "접근성 기준 충족", owner: "" },
  { category: "uiux", name: "사용자 피드백 반영", owner: "" },
  { category: "Development", name: "핵심 기능 구현", owner: "" },
  { category: "uiux", name: "UI 가이드 준수", owner: "" },
  { category: "Cloud", name: "클라우드 네이티브 구현", owner: "" },
  { category: "Development", name: "업무 로직 검증", owner: "" },
  { category: "Development", name: "예외 처리", owner: "" },
  { category: "test", name: "연동 테스트", owner: "" },
  { category: "Development", name: "성능 기준 충족", owner: "" },
  { category: "db", name: "ERD 검토", owner: "" },
  { category: "Design", name: "인덱스 설계", owner: "" },
  { category: "Ai", name: "AI-OCR/RPA/지능형 서비스 구현", owner: "" },
  { category: "db", name: "데이터 무결성", owner: "" },
  { category: "db", name: "백업/복구 절차", owner: "" },
  { category: "db", name: "쿼리 성능 검증", owner: "" },
  { category: "transition", name: "이행 및 운영전환 확인", owner: "" },
  { category: "Education", name: "교육 및 기술이전 확인", owner: "" },
  { category: "Stabilization", name: "안정화 및 완료 확인", owner: "" },
];

const STORAGE_KEY = "progress-dashboard-data-v1";

function createDefaultState() {
  return {
    items: DEFAULT_ITEMS.map((item, index) => ({
      id: `item-${index + 1}`,
      category: item.category,
      name: item.name,
      owner: item.owner,
      status: "pending",
      note: "",
      updatedAt: new Date().toISOString(),
    })),
  };
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return createDefaultState();
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed.items || !Array.isArray(parsed.items)) {
      return createDefaultState();
    }
    return parsed;
  } catch {
    return createDefaultState();
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getCategoryMeta(categoryId) {
  return CATEGORIES.find((category) => category.id === categoryId);
}
