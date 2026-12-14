export function fillPhotoMatte(context,state,x,y,width,height){
 if(!state.preservePhotoColor||!(Number(state.zoom)<1))return;
 context.save();
 context.fillStyle=state.photoMatteColor||'#ffffff';
 context.fillRect(x,y,width,height);
 context.restore();
}
