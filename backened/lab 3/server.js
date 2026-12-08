import http from "http";
const server=http.createServer((req,res)=>{
    //   res.statusCode=201;
    //   res.setHeader("Content-type","text/plane");
    //   res.end("Hello Serever.")
    const url=req.url;
    const method=req.method;
    if(url=="/msg" && method == "GET"){
        res.end("This is Welcome Message from Server");
    }
    else if(url=="/sys" && method == "GET"){
        res.end("This is System Information");
    }
    else if(url.startsWith("/delete") && method=="DELETE"){
        res.end("This is delete request");
    }
})
server.listen(3000,()=>{
    console.log("Server is running on port number 3000");
})