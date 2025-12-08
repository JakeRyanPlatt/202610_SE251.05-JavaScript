//canvas and context
let c = document.querySelector(`#pong`);
let ctx = c.getContext(`2d`);
let states = [];
let o = [];
let pad = [];
let g = [];
let goals = [];
let sides = {
        top: c.height/2 + (c.height/2 * -1), 
        right: c.width/2 + (c.width/2 * 1), 
        bottom: c.height/2 + (c.height/2 * 1), 
        left: c.width/2 + (c.width/2 * -1)
    };
let timer, ball, currentState;
player = [
    new User().setProps({h:150,  force:1, fill:`#ffff00`}),
    new User().setProps({h:150,  force:1, fill:`#ffff00`, keys:{u:"ArrowUp", d:"ArrowDown", s:"ArrowLeft"}})
]


init();

// ===== Mouse / Touch drag controls for paddles =====
// Allows clicking/touching a paddle and dragging it vertically inside the canvas
let isDragging = false;
let dragIndex = null;
let offsetY = 0; // mouse/touch offset relative to paddle center

function getCanvasPosFromClient(clientX, clientY) {
    const rect = c.getBoundingClientRect();
    return {
        x: clientX - rect.left,
        y: clientY - rect.top
    };
}

function onMouseMove(e) {
    if (!isDragging || dragIndex === null) return;
    const pos = getCanvasPosFromClient(e.clientX, e.clientY);
    const newY = pos.y - offsetY;
    const p = pad[dragIndex];
    // constrain inside canvas
    p.y = Math.max(p.h/2, Math.min(c.height - p.h/2, newY));
    p.vy = 0; // stop velocity while dragging
}

// Start dragging when clicking a paddle area
c.addEventListener('mousedown', function(e) {
    const pos = getCanvasPosFromClient(e.clientX, e.clientY);
    for (let i = 0; i < pad.length; i++) {
        const p = pad[i];
        if (!p) continue;
        const halfW = (p.w || 20) / 2;
        const halfH = (p.h || 100) / 2;
        // clickable region is around the paddle rectangle
        if (pos.x >= p.x - halfW * 1.5 && pos.x <= p.x + halfW * 1.5 && pos.y >= p.y - halfH && pos.y <= p.y + halfH) {
            isDragging = true;
            dragIndex = i;
            offsetY = pos.y - p.y;
            window.addEventListener('mousemove', onMouseMove);
            e.preventDefault();
            break;
        }
    }
}, true);

// Stop dragging
window.addEventListener('mouseup', function() {
    if (isDragging) {
        isDragging = false;
        dragIndex = null;
        window.removeEventListener('mousemove', onMouseMove);
    }
}, true);

// Touch support
function onTouchMove(e) {
    if (!isDragging || dragIndex === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    const pos = getCanvasPosFromClient(touch.clientX, touch.clientY);
    const newY = pos.y - offsetY;
    const p = pad[dragIndex];
    p.y = Math.max(p.h/2, Math.min(c.height - p.h/2, newY));
    p.vy = 0;
    e.preventDefault();
}

c.addEventListener('touchstart', function(e) {
    const touch = e.touches[0];
    if (!touch) return;
    const pos = getCanvasPosFromClient(touch.clientX, touch.clientY);
    for (let i = 0; i < pad.length; i++) {
        const p = pad[i];
        if (!p) continue;
        const halfW = (p.w || 20) / 2;
        const halfH = (p.h || 100) / 2;
        if (pos.x >= p.x - halfW * 1.5 && pos.x <= p.x + halfW * 1.5 && pos.y >= p.y - halfH && pos.y <= p.y + halfH) {
            isDragging = true;
            dragIndex = i;
            offsetY = pos.y - p.y;
            window.addEventListener('touchmove', onTouchMove, {passive: false});
            e.preventDefault();
            break;
        }
    }
}, {passive: false});

window.addEventListener('touchend', function() {
    if (isDragging) {
        isDragging = false;
        dragIndex = null;
        window.removeEventListener('touchmove', onTouchMove);
    }
}, true);


//Main Game Loop
function main()
{
    //erases the canvas
    ctx.clearRect(0,0,c.width,c.height);
    states[currentState]();
}

function init()
{   
    //pad 1 and 2
    o[0] = new Box().setProps(player[0]).setProps({x:10, dir:1});
    o[1] = new Box().setProps(player[1]).setProps({x:c.width-10, dir:-1});
    //ball
    o[2] = new Box().setProps({w:20, h:20, vx:-2, vy:0, fill:`rgb(255,255,255)`});
    //goals 1 and 2
    o[3] = new Box().setProps({x:o[0].x + ((c.width +10 ) * o[0].dir), h:c.height, w:20, fill:`green`});
    o[4] = new Box().setProps({x:o[1].x + ((c.width +10 ) * o[1].dir), h:c.height, w:20, fill:`teal`});
    
    player[0].pad = o[0];
    player[1].pad = o[1];
    pad = [o[0], o[1]];
    ball = o[2];
    goals = [o[3], o[4]];
    scoreBoard = document.querySelectorAll("#scoreboard div p");
    currentState = `game`;
    //timer to make the game run at 60fps
    clearTimeout(timer);
    timer = setInterval(main, 1000/60);
}


states[`pause`] = function(){
    o.forEach(function (i){
        i.draw()
    })
    if(keys[`Escape`])
    {
        currentState =`game`
    }
   
}
states[`game`] = function()
{

  
    //ball movement
    ball.move();

    if(ball.y < sides.top + ball.h/2)
    {
        ball.y = sides.top + ball.h/2;
        ball.vy = -ball.vy;
    }
    if(ball.y > sides.bottom - ball.h/2)
    {
        ball.y = sides.bottom - ball.h/2;
        ball.vy = -ball.vy;
    }

    for(let i=0; i<pad.length; i++)
    {
        if(keys[player[i].keys.u])
        {
            pad[i].vy += -player[i].force;
        }

        if(keys[player[i].keys.d])
        {
            pad[i].vy += player[i].force;
        }

        
        //applies friction
        pad[i].vy *= player[i].fy;
        //player movement
        pad[i].move();

        //pad[0] collision
        if(pad[i].y < pad[i].h/2)
        {
            pad[i].y = pad[i].h/2;
            pad[i].vy =0;
        }
        if(pad[i].y > c.height-pad[i].h/2)
        {
            pad[i].y = c.height-pad[i].h/2;
            pad[i].vy =0;
        }
        
        if(ball.collide(goals[i]))
        {
            ball.x = c.width/2;
            let scoringPlayer = 1 - i;
            player[scoringPlayer].score++;
            console.log("Goal scored! Player", scoringPlayer + 1, 'now has', player[scoringPlayer].score, 'points');
            console.log("scoreBoard element:", scoreBoard[scoringPlayer]);
            scoreBoard[scoringPlayer].innerHTML = player[scoringPlayer].score
        }

        if(ball.collide(pad[i]))
        {
            ball.x = pad[i].x + pad[i].dir * (pad[i].w/2 + ball.w/2);
            ball.vx = pad[i].dir * player[i].power;
            
            if(keys[player[i].keys.s])
            {
                ball.vy = 0;
                ball.vx = player[i].power * pad[i].dir
            }
            else
            {
                if(ball.y < pad[i].y - pad[i].h/6)
                {
                    ball.vy = -player[i].power;
                }
                if(ball.y > pad[i].y + pad[i].h/6)
                {
                    ball.vy = player[i].power;
                }
            }
        }
       
    }
    
    //draw the objects (Uses the array forEach function where i is the object stored in the o Array)
    o.forEach(function (i){
        i.draw()
    })
    pad.forEach(function(i){
        i.debug()
    })

}




