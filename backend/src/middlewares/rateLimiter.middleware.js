const requestCounts = new Map();

const MAX_REQ = 5;
const WINDOW_MS = 60*1000;

function allowedReq(req, res, next) {
    const clientIP = req.ip;
    const now = Date.now();

    if(!requestCounts.has(clientIP)){
        requestCounts.set(clientIP,{
            count: 1,
            windowStart : now
        })
    }
    else{
        const record = requestCounts.get(clientIP);
        if(now - record.windowStart >= WINDOW_MS){
            record.count = 1;
            record.windowStart = now;
        }
        else{
            record.count++;
        }
    }
    const record = requestCounts.get(clientIP);
    const resetTime  =  record.windowStart + WINDOW_MS;
    const secondsUntilReset = Math.max(
        0,
        Math.ceil((resetTime - now)/1000)
    );
    const remainingReq = Math.max(0, MAX_REQ - record.count);


    res.set("RateLimit-Limit", String(MAX_REQ));
    res.set("RateLimit-Remaining", String(remainingReq));
    res.set("RateLimit-Reset", String(secondsUntilReset));

    if(record.count > MAX_REQ){
        res.set("Retry-After", String(secondsUntilReset));
        return res.status(429).json({
            message: "Too many requests"
        })
    }
    else {
        next();
    }
}

function cleanupExpiredEntries() {
    const now = Date.now();
    for (const [clientIP, record] of requestCounts) {
        if(now - record.windowStart >= WINDOW_MS){
            requestCounts.delete(clientIP);
        }        
    }
}

const cleanupTimer = setInterval(cleanupExpiredEntries, WINDOW_MS);

module.exports = allowedReq;