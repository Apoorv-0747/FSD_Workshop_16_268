import {EventEmitter} from 'node:events';
function createDOMElement(){
    const Emitter = new EventEmitter();
    return {
addEventListener(EventName, callback)  { 
    Emitter.on(EventName, callback);
},

removeEventListener(EventName, callback)  {
    Emitter.off(EventName, callback);
},
dispatchEvent(EventName)  {
    Emitter.emit(EventName);
},
}
}
const button = createDOMElement();

function handleClick(Event){

    console.log("Button clicked!");
    // button.removeEventListener("click",() => {
    //     console.log("Button clicked!");
    // });
    button.dispatchEvent("click");
    button.addEventListener("click", handleClick);
}

function handleClick(event) {
    console.log(Button Clicked);
    console.log(Event Type )
}


