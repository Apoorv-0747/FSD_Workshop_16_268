console.log("start")
process.nextTick(()=>{
    console.log("nexttick");
});
setTimeout(()=>{
    console.log("setTimeout");
},5000);

setImmediate(()=>{
    console.log("Immediate");
});
console.log("End");