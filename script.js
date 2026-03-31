let handpose;
let video;
let predictions = [];
let dots = [];
// 극강의 부드러움을 위해 lerp 수치를 0.1로 유지
let pointers = [{ x: 0, y: 0 }, { x: 0, y: 0 }];

function setup() {
    createCanvas(windowWidth, windowHeight);

    // 카메라 설정 및 미니멀한 톤 유지
    video = createCapture(VIDEO);
    video.size(640, 480);
    video.hide();

    // 5개의 그리드 기반 고른 분포 생성
    for (let i = 0; i < 5; i++) {
        let sectionW = width / 5;
        dots.push({
            x: random(sectionW * i + 100, sectionW * (i + 1) - 100),
            y: random(height * 0.2, height * 0.8),
            currentSize: 60,
        });
    }

    handpose = ml5.handpose(video, () => {
        console.log("Model Ready");
    });

    handpose.on("predict", results => {
        predictions = results;
    });
}

function draw() {
    background(255); // Antigravity White 배경

    // 1. 상단 중앙 사각형 카메라 가이드 피드 삭제 (수정 완료)
    // 이 부분에 있던 guideW, guideH 로직을 통째로 삭제했습니다.

    if (predictions.length > 0) {
        for (let i = 0; i < Math.min(predictions.length, 2); i++) {
            let hand = predictions[i];
            let landmarks = hand.landmarks;

            // 전체 화면 매핑 및 부드러운 좌표 변환
            let rawX = landmarks[8][0];
            let rawY = landmarks[8][1];
            let targetX = map(rawX, 50, 590, width, 0);
            let targetY = map(rawY, 50, 430, 0, height);

            let thumbX = map(landmarks[4][0], 50, 590, width, 0);
            let thumbY = map(landmarks[4][1], 50, 430, 0, height);

            // 포인터 부드러움 적용 (lerp)
            pointers[i].x = lerp(pointers[i].x, targetX, 0.1);
            pointers[i].y = lerp(pointers[i].y, targetY, 0.1);

            // 손가락 벌림 거리 계산 (Pinch/Spread)
            let fingerDist = dist(targetX, targetY, thumbX, thumbY);

            // 2. 크기 업데이트 및 상태 유지 로직
            for (let dot of dots) {
                let d = dist(pointers[i].x, pointers[i].y, dot.x, dot.y);

                // 손가락이 점 감지 범위 안에 있을 때만 실시간 크기 조절
                if (d < dot.currentSize / 2 + 100) {
                    // 벌린 상태(SPREAD)에서 범위를 벗어나도 커진 크기를 유지함
                    let targetSize = map(fingerDist, 30, 220, 60, 450, true);
                    dot.currentSize = lerp(dot.currentSize, targetSize, 0.1);
                }
            }

            // 부드러운 회색 포인터 시각화
            fill(180, 100);
            noStroke();
            ellipse(pointers[i].x, pointers[i].y, 22);
        }
    }

    // 3. 거울 효과가 적용된 5개의 원형 점 그리기
    for (let dot of dots) {
        push();
        translate(dot.x - dot.currentSize / 2, dot.y - dot.currentSize / 2);

        // 원형 마스크 적용
        drawingContext.beginPath();
        drawingContext.arc(dot.currentSize / 2, dot.currentSize / 2, dot.currentSize / 2, 0, Math.PI * 2);
        drawingContext.clip();

        // 카메라 피드 크롭 및 매핑 로직
        let camW = video.width;
        let camH = video.height;
        let side = min(camW, camH);
        let camX = (camW - side) / 2;
        let camY = (camH - side) / 2;

        // 거울 모드 이미지를 원형 안으로 렌더링
        image(video, dot.currentSize, 0, -dot.currentSize, dot.currentSize, camX, camY, side, side);
        pop();
    }
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}