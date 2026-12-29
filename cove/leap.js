// Arc in world coordinates. Resolve the landing against the surface AFTER horizontal movement.
export function bayLeap(fromY,groundY,seconds){
 const worldY=fromY+seconds*(3.92-4.9*seconds);
 return {height:Math.max(0,worldY-groundY),landed:seconds>0&&worldY<=groundY}
}
