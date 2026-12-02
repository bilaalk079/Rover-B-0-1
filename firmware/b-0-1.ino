#include <WiFi.h>
#include <AsyncTCP.h>
#include <ESPAsyncWebServer.h>
#include <ESP32Servo.h>

//wifi config
const char *ssid = "B-ROVER-0";
const char *password = "rover-2026";

//Right side pins
const int MRA_IN1 = 19;
const int MRA_IN2 = 21;
const int MRB_IN1 = 22;
const int MRB_IN2 = 23;
//Left side pins
const int LRA_IN1 = 32;
const int LRA_IN2 = 33;
const int LRB_IN1 = 25;
const int LRB_IN2 = 26;

// Additional required pins
const int PWMA_PIN = 18;
const int PWMB_PIN = 5;
const int STBY_PIN = 4;

//Servo and ultrasonic sensor pins
Servo myServo;
const int TRIG = 13;
const int ECHO = 34;
const int SERVO_PIN = 15;

// Timing
unsigned long lastCommandTime = 0;
const unsigned long COMMAND_TIMEOUT = 1000;

enum RoverMode {
  AUTOMATIC,
  MANUAL
};

volatile RoverMode mode = AUTOMATIC;


float leftDistance = 0;
float frontDistance = 0;
float rightDistance = 0;
float movingDistance = 0;

const int safeDistance = 15;

//IP address definition for private local network (AP [Hotspot] mode)
IPAddress local_ip(192, 168, 4, 1);  // The static IP address for your ESP32
IPAddress gateway(192, 168, 4, 1);   // Gateway IP (usually the same as local_ip)
IPAddress subnet(255, 255, 255, 0);


AsyncWebServer server(80);          // New server instance definition.
String incomingPayload = "";        // Payload (text/plain) from POST requests
volatile bool newDataFlag = false;  // this is there so the loop knows there is a new request/command it's volatile so the compiler never caches it.

void setup() {
  Serial.begin(115200);

  // Configure the AP with the fixed IP settings
  WiFi.softAPConfig(local_ip, gateway, subnet);

  // starts the wifi access point
  WiFi.softAP(ssid, password);

  // setup the pins for driving all motors as output
  pinMode(MRA_IN1, OUTPUT);
  pinMode(MRA_IN2, OUTPUT);
  pinMode(MRB_IN1, OUTPUT);
  pinMode(MRB_IN2, OUTPUT);
  pinMode(LRA_IN1, OUTPUT);
  pinMode(LRA_IN2, OUTPUT);
  pinMode(LRB_IN1, OUTPUT);
  pinMode(LRB_IN2, OUTPUT);

  pinMode(PWMA_PIN, OUTPUT);
  pinMode(PWMB_PIN, OUTPUT);
  pinMode(STBY_PIN, OUTPUT);

  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);

  // allocation of all timers for ESP32Servo
  ESP32PWM::allocateTimer(0);
  ESP32PWM::allocateTimer(1);
  ESP32PWM::allocateTimer(2);
  ESP32PWM::allocateTimer(3);

  myServo.setPeriodHertz(50);  // Standard 50Hz servo
  myServo.attach(SERVO_PIN, 500, 2400);

  // Takes the driver out of standby mode
  digitalWrite(STBY_PIN, HIGH);

  // Sets motor speed (HIGH gives 100% duty cycle speed)
  digitalWrite(PWMA_PIN, HIGH);
  digitalWrite(PWMB_PIN, HIGH);

  //sets endpoint for knowing the server is connected and can receive commands
  server.on("/check-connection", HTTP_GET, [](AsyncWebServerRequest *request) {
    request->send(200, "application/json", "{\"success\":\"Rover connected successfully\"}");
  });

  //sets endpoint for receiving commands up and parse string (text/plain)
  server.on("/api/data", HTTP_POST, [](AsyncWebServerRequest *request) {
    // check if the request actually has a body payload
    if (!request->hasArg("plain")) {
      request->send(400, "application/json", "{\"error\":\"Missing request body\"}");
      return;
    }

    // Extract the payload text
    String tempPayload = request->arg("plain");

    // Check if the extracted command is empty
    if (tempPayload.length() == 0) {
      request->send(400, "application/json", "{\"error\":\"Empty command payload\"}");
      return;
    }

    // Update globals and flag safely
    incomingPayload = tempPayload;
    newDataFlag = true;

    request->send(200, "application/json", "{\"status\":\"success\"}");
  });

  server.on("/switch-to-automatic", HTTP_GET, [](AsyncWebServerRequest *request) {
    mode = AUTOMATIC;
    request->send(200, "application/json", "{\"status\":\"switched back to automatic mode successfully\"}");
  });

  server.on("/switch-to-manual", HTTP_GET, [](AsyncWebServerRequest *request) {
    newDataFlag = false;  // forget any command that arrived before manual mode
    mode = MANUAL;
    request->send(200, "application/json", "{\"status\":\"switched to manual mode successfully\"}");
  });

  //Start server
  server.begin();
}

//Motor movements
void moveForward() {
  digitalWrite(MRA_IN1, HIGH);
  digitalWrite(MRA_IN2, LOW);
  digitalWrite(MRB_IN1, HIGH);
  digitalWrite(MRB_IN2, LOW);

  digitalWrite(LRA_IN1, HIGH);
  digitalWrite(LRA_IN2, LOW);
  digitalWrite(LRB_IN1, HIGH);
  digitalWrite(LRB_IN2, LOW);
}

void moveBackward() {
  digitalWrite(MRA_IN1, LOW);
  digitalWrite(MRA_IN2, HIGH);
  digitalWrite(MRB_IN1, LOW);
  digitalWrite(MRB_IN2, HIGH);

  digitalWrite(LRA_IN1, LOW);
  digitalWrite(LRA_IN2, HIGH);
  digitalWrite(LRB_IN1, LOW);
  digitalWrite(LRB_IN2, HIGH);
}

void turnRight() {
  digitalWrite(MRA_IN1, HIGH);
  digitalWrite(MRA_IN2, LOW);
  digitalWrite(MRB_IN1, HIGH);
  digitalWrite(MRB_IN2, LOW);

  digitalWrite(LRA_IN1, LOW);
  digitalWrite(LRA_IN2, HIGH);
  digitalWrite(LRB_IN1, LOW);
  digitalWrite(LRB_IN2, HIGH);
}

void turnLeft() {
  digitalWrite(MRA_IN1, LOW);
  digitalWrite(MRA_IN2, HIGH);
  digitalWrite(MRB_IN1, LOW);
  digitalWrite(MRB_IN2, HIGH);

  digitalWrite(LRA_IN1, HIGH);
  digitalWrite(LRA_IN2, LOW);
  digitalWrite(LRB_IN1, HIGH);
  digitalWrite(LRB_IN2, LOW);
}

void stopMotors() {
  digitalWrite(MRA_IN1, LOW);
  digitalWrite(MRA_IN2, LOW);
  digitalWrite(MRB_IN1, LOW);
  digitalWrite(MRB_IN2, LOW);

  digitalWrite(LRA_IN1, LOW);
  digitalWrite(LRA_IN2, LOW);
  digitalWrite(LRB_IN1, LOW);
  digitalWrite(LRB_IN2, LOW);
}

float readDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  long duration = pulseIn(ECHO, HIGH, 30000);

  if (duration == 0) {
    Serial.println("NO ECHO");
  }

  float distance = duration * 0.0343 / 2;
  return distance;
}

void readDistances() {
  myServo.write(90);
  delay(500);
  frontDistance = readDistance();

  myServo.write(10);
  delay(500);
  leftDistance = readDistance();

  myServo.write(170);
  delay(500);
  rightDistance = readDistance();

  myServo.write(90);
  delay(500);
}

void moveForwardAndMonitor() {
  myServo.write(90);

  while (true) {
    movingDistance = readDistance();

    Serial.println(movingDistance);

    if (movingDistance <= safeDistance) {
      stopMotors();
      break;
    }

    moveForward();
    delay(50);
  }
}

// loop code
void loop() {
  if (mode == MANUAL) {
    if (newDataFlag) {
      newDataFlag = false;
      lastCommandTime = millis();
      if (incomingPayload == "forward") {
        moveForward();
      } else if (incomingPayload == "backward") {
        moveBackward();
      } else if (incomingPayload == "left") {
        turnLeft();
      } else if (incomingPayload == "right") {
        turnRight();
      } else if (incomingPayload == "stop") {
        stopMotors();
      }
    }

    // stop motors if no command is received within the timeout window
    if (millis() - lastCommandTime > COMMAND_TIMEOUT) {
      stopMotors();
    }
  } else if (mode == AUTOMATIC) {
    readDistances();
    if (frontDistance > safeDistance) {
      moveForwardAndMonitor();
    } else if (leftDistance > rightDistance && leftDistance > safeDistance) {
      turnRight();
      delay(800);
      moveForwardAndMonitor();
    } else if (rightDistance > safeDistance) {
      turnLeft();
      delay(800);
      moveForwardAndMonitor();
    } else {
      moveBackward();
      delay(2000);
      stopMotors();
    }
  }

  delay(200);
}
