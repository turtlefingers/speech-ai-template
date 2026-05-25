// ==========================================
// [AI 도구(Function Calling) 설정 영역]
// 새로운 드로잉 함수를 만들면, 
// 아래 AI_TOOLS 배열에 형식에 맞춰 추가하기만 하면 작동합니다!
// ==========================================
let AI_TOOLS = [
  {
    declaration: {
      name: "face",
      description: "얼굴을 지정된 위치(x, y)에 특정 각도(angle)로 회전하여 캔버스에 그립니다. 만약 사용자가 위치(x, y)나 각도(angle)를 명시하지 않았다면, 0~400 범위 내의 임의의 위치 및 임의의 각도를 스스로 정해서(무작위 값을 결정해서) 채워 넣으십시오.",
      parameters: {
        type: "OBJECT",
        properties: {
          x: {
            type: "NUMBER",
            description: "얼굴의 중심 x좌표 (0~400 사이의 숫자. '우측'이면 300~350, '좌측'이면 50~100, 언급이 없으면 임의의 값)"
          },
          y: {
            type: "NUMBER",
            description: "얼굴의 중심 y좌표 (0~400 사이의 숫자. '하단'이면 300~350, '상단'이면 50~100, 언급이 없으면 임의의 값)"
          },
          angle: {
            type: "NUMBER",
            description: "얼굴의 회전 각도 (도(degree) 단위. 특별한 회전 언급이 없으면 0)"
          }
        }
      }
    },
    // 실제 드로잉 함수 실행 및 전처리 핸들러
    handler: (args) => {
      const x = args.x !== undefined ? Number(args.x) : Math.floor(Math.random() * 300) + 50;
      const y = args.y !== undefined ? Number(args.y) : Math.floor(Math.random() * 300) + 50;
      const angle = args.angle !== undefined ? Number(args.angle) : Math.floor(Math.random() * 360) - 180;

      face(x, y, angle);
      return { success: true, message: `얼굴을 (${x}, ${y}) 위치에 각도 ${angle}도로 그렸습니다.` };
    }
  },
  {
    declaration: {
      name: "clearCanvas",
      description: "캔버스를 깨끗하게 비웁니다(배경을 220 밝기의 회색으로 초기화)."
    },
    // 실제 캔버스 클리어 함수 실행 핸들러
    handler: () => {
      clearCanvas();
      return { success: true, message: "캔버스를 초기화했습니다." };
    }
  }
];
