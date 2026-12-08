import { EventEmitter } from 'node:events';
const task = new EventEmitter();

task.on("greet", name => {
    console.log(`Hello, ${name}! Welcome to the session. `);
});

task.on("exit",reason => {
    console.log(`aaj maja aaya kyuki . ek ladka bhaga diya gya ${reason}`);

});

task.on("greet", name => {
    console.log(`I Have Successfully completed my class, ${name}!`);
});

task.emit("greet", "Apoorv ");
task.emit("exit", "class completed.");
