
import React, { useRef, useEffect, useCallback } from 'react';
import { GameState } from '../types';

interface GameEngineProps {
  gameState: GameState;
  onObstacleHit: () => void;
  score: number;
  setScore: (s: number) => void;
}

export const GameEngine: React.FC<GameEngineProps> = ({ 
  gameState, 
  onObstacleHit, 
  score,
  setScore 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reqRef = useRef<number>();
  
  // Game Logic Refs (mutable without re-renders)
  const frameCount = useRef(0);
  const speed = useRef(4);
  const distance = useRef(0);
  
  // Player Physics
  const player = useRef({
    x: 100,
    y: 0, // Will be calculated based on ground
    width: 40,
    height: 60,
    vy: 0,
    isJumping: false,
    color: '#FF5733'
  });
  
  // Obstacles
  const obstacles = useRef<Array<{x: number, type: 'CRATE' | 'WALL', width: number, height: number, passed: boolean}>>([]);

  // Visuals
  const cityScroll = useRef(0);
  const cloudScroll = useRef(0);

  const GROUND_HEIGHT = 100;

  // Procedural City Generation
  const buildings = useRef<Array<{x: number, w: number, h: number, c: string}>>([]);
  
  const initCity = () => {
    buildings.current = [];
    for(let i = 0; i < 20; i++) {
      buildings.current.push({
        x: i * 100,
        w: 60 + Math.random() * 60,
        h: 100 + Math.random() * 200,
        c: ['#A78BFA', '#60A5FA', '#34D399', '#FBBF24'][Math.floor(Math.random() * 4)]
      });
    }
  };

  const jump = useCallback(() => {
    if (!player.current.isJumping && gameState === GameState.PLAYING) {
      player.current.vy = -24; // Jump force increased
      player.current.isJumping = true;
    }
  }, [gameState]);

  // Input handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        jump();
      }
    };
    const handleTouchStart = () => jump();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
    };
  }, [jump]);

  // The Game Loop
  const update = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (gameState !== GameState.PLAYING) {
       // Even if paused, we render the last frame so the screen isn't blank
       draw(ctx, width, height);
       return;
    }

    // Physics Constants
    const GRAVITY = 0.8;
    const BASE_GROUND_Y = height - GROUND_HEIGHT;

    // Update Player
    player.current.vy += GRAVITY;
    player.current.y += player.current.vy;

    // Ground collision
    if (player.current.y + player.current.height >= BASE_GROUND_Y) {
      player.current.y = BASE_GROUND_Y - player.current.height;
      player.current.vy = 0;
      player.current.isJumping = false;
    }

    // Scroll Backgrounds
    cityScroll.current -= speed.current * 0.2;
    cloudScroll.current -= speed.current * 0.1;
    distance.current += speed.current;

    // Update Score roughly based on distance
    if (frameCount.current % 10 === 0) {
       setScore(Math.floor(distance.current / 10));
    }

    // Manage Buildings (Parallax Loop)
    buildings.current.forEach(b => {
        b.x -= speed.current * 0.2;
    });
    // Recycle buildings
    if (buildings.current.length > 0 && buildings.current[0].x + buildings.current[0].w < -100) {
        const first = buildings.current.shift();
        if (first) {
            const lastX = buildings.current[buildings.current.length - 1].x;
            const lastW = buildings.current[buildings.current.length - 1].w;
            first.x = lastX + lastW + 20; 
            buildings.current.push(first);
        }
    }

    // Manage Obstacles
    // Spawn logic
    if (frameCount.current % 180 === 0 && Math.random() > 0.3) { // Approx every 3 seconds
        obstacles.current.push({
            x: width + 100,
            type: Math.random() > 0.5 ? 'CRATE' : 'WALL',
            width: 50,
            height: Math.random() > 0.5 ? 50 : 90,
            passed: false
        });
    }

    // Move obstacles
    obstacles.current.forEach(obs => {
        obs.x -= speed.current;
    });

    // Cleanup off-screen obstacles
    obstacles.current = obstacles.current.filter(obs => obs.x + obs.width > -100);

    // Collision Detection
    // Simple AABB
    const p = player.current;
    for (const obs of obstacles.current) {
        if (!obs.passed && 
            p.x < obs.x + obs.width &&
            p.x + p.width > obs.x &&
            p.y < BASE_GROUND_Y - obs.height + obs.height && // Roughly checking overlap
            p.y + p.height > BASE_GROUND_Y - obs.height // Obstacles are on ground
           ) {
             // Check if collision is actually happening
             // Simplified: collision if rects overlap
             // The obstacle Y is effectively BASE_GROUND_Y - obs.height
             const obsY = BASE_GROUND_Y - obs.height;
             
             if (p.y + p.height > obsY) {
                onObstacleHit();
                // Move obstacle away slightly so we don't re-collide instantly after resuming
                obs.x += 100; 
                obs.passed = true; // Mark as interacted so we don't double trigger
             }
        }
    }

    frameCount.current++;
    draw(ctx, width, height);
    reqRef.current = requestAnimationFrame(() => update(ctx, width, height));
  }, [gameState, onObstacleHit, setScore]);


  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const BASE_GROUND_Y = height - GROUND_HEIGHT;

    // 1. Sky
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#7DD3FC"); // Sky 300
    gradient.addColorStop(1, "#BAE6FD"); // Sky 200
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // 2. Clouds (Simple circles)
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    [0, 400, 800].forEach(offset => {
        const x = (cloudScroll.current + offset) % (width + 400);
        const drawX = x < -200 ? x + width + 400 : x; // wrap logic simplified
        ctx.beginPath();
        ctx.arc(drawX, 80, 40, 0, Math.PI * 2);
        ctx.arc(drawX + 50, 70, 50, 0, Math.PI * 2);
        ctx.arc(drawX + 100, 80, 40, 0, Math.PI * 2);
        ctx.fill();
    });

    // 3. Cityscape (Background)
    buildings.current.forEach(b => {
        ctx.fillStyle = b.c;
        // Apply parallax
        ctx.fillRect(b.x, BASE_GROUND_Y - b.h, b.w, b.h);
        // Windows
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        for(let wy = 10; wy < b.h; wy += 30) {
            for(let wx = 10; wx < b.w - 10; wx += 20) {
                ctx.fillRect(b.x + wx, BASE_GROUND_Y - b.h + wy, 10, 15);
            }
        }
    });

    // 4. Ground
    ctx.fillStyle = "#34D399"; // Emerald 400
    ctx.fillRect(0, BASE_GROUND_Y, width, GROUND_HEIGHT);
    // Grass details
    ctx.fillStyle = "#10B981"; // Emerald 500
    ctx.fillRect(0, BASE_GROUND_Y, width, 10);

    // 5. Obstacles
    obstacles.current.forEach(obs => {
        // Crate/Wall look
        ctx.fillStyle = obs.type === 'CRATE' ? '#F59E0B' : '#64748B'; // Amber or Slate
        const obsY = BASE_GROUND_Y - obs.height;
        ctx.fillRect(obs.x, obsY, obs.width, obs.height);
        
        // Detail
        ctx.strokeStyle = "rgba(0,0,0,0.2)";
        ctx.lineWidth = 4;
        ctx.strokeRect(obs.x, obsY, obs.width, obs.height);
        
        if (obs.type === 'CRATE') {
            ctx.beginPath();
            ctx.moveTo(obs.x, obsY);
            ctx.lineTo(obs.x + obs.width, obsY + obs.height);
            ctx.moveTo(obs.x + obs.width, obsY);
            ctx.lineTo(obs.x, obsY + obs.height);
            ctx.stroke();
        }
    });

    // 6. Player
    const p = player.current;
    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    ctx.ellipse(p.x + p.width/2, BASE_GROUND_Y - 5, p.width/2, 5, 0, 0, Math.PI*2);
    ctx.fill();

    // Body (Rounded Rect)
    ctx.fillStyle = p.color;
    roundRect(ctx, p.x, p.y, p.width, p.height, 10);
    ctx.fill();
    
    // Face (Eyes)
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(p.x + 10, p.y + 15, 6, 0, Math.PI*2); // Left Eye
    ctx.arc(p.x + 30, p.y + 15, 6, 0, Math.PI*2); // Right Eye
    ctx.fill();
    
    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(p.x + 12, p.y + 15, 2, 0, Math.PI*2); // Left Pupil
    ctx.arc(p.x + 32, p.y + 15, 2, 0, Math.PI*2); // Right Pupil
    ctx.fill();

    // Mouth
    ctx.beginPath();
    ctx.arc(p.x + 20, p.y + 30, 8, 0, Math.PI, false);
    ctx.stroke();

    // Legs animation (Simple bobbing)
    if (gameState === GameState.PLAYING && !p.isJumping) {
        const runCycle = Math.sin(frameCount.current * 0.5) * 10;
        // Leg 1
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(p.x + 10, p.y + p.height - 5);
        ctx.lineTo(p.x + 5 - runCycle, p.y + p.height + 10);
        ctx.stroke();
        // Leg 2
        ctx.beginPath();
        ctx.moveTo(p.x + 30, p.y + p.height - 5);
        ctx.lineTo(p.x + 35 + runCycle, p.y + p.height + 10);
        ctx.stroke();
    }
  };

  // Helper for Rounded Rect
  const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  // Init
  useEffect(() => {
    initCity();
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Setup sizing
    const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Start loop
    reqRef.current = requestAnimationFrame(() => update(ctx, canvas.width, canvas.height));

    return () => {
        window.removeEventListener('resize', resize);
        if (reqRef.current) cancelAnimationFrame(reqRef.current);
    };
  }, [update]);

  // Reset game state logic handling
  useEffect(() => {
      if (gameState === GameState.MENU) {
          // Reset internal refs
          frameCount.current = 0;
          distance.current = 0;
          obstacles.current = [];
          player.current.y = 0;
          player.current.vy = 0;
          initCity();
      }
  }, [gameState]);

  return (
    <canvas 
        ref={canvasRef} 
        className="absolute inset-0 block"
    />
  );
};
