-- ============================================================
-- REFUGEE MANAGEMENT SYSTEM
-- Clean, ordered script for Oracle SQL Developer
-- ============================================================

-- ============================================================
-- SEQUENCES
-- ============================================================
CREATE SEQUENCE SEQ_ORG         START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_COORDINATOR START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_SHELTER     START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_CAMP        START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_DOCTOR      START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_REFUGEE     START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_CONTACT     START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_FAMILY      START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_MEDREC      START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_INVENTORY   START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_VOLUNTEER   START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_INCIDENT    START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_DONATION    START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_USERS       START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE SEQ_AID         START WITH 1 INCREMENT BY 1;

-- ============================================================
-- 1. ORGANIZATION
-- ============================================================
CREATE TABLE Organization (
  Org_id  NUMBER PRIMARY KEY,
  name    VARCHAR2(100) NOT NULL,
  phone   VARCHAR2(20),
  email   VARCHAR2(100)
);

CREATE OR REPLACE TRIGGER trg_org_id
BEFORE INSERT ON Organization
FOR EACH ROW
BEGIN
  :NEW.Org_id := SEQ_ORG.NEXTVAL;
END;
/

-- ============================================================
-- 2. COORDINATOR
-- ============================================================
CREATE TABLE Coordinator (
  Coordinator_id   NUMBER PRIMARY KEY,
  Coordinator_name VARCHAR2(100) NOT NULL,
  Phone            VARCHAR2(20),
  Email            VARCHAR2(100) UNIQUE
);

CREATE OR REPLACE TRIGGER trg_coordinator_id
BEFORE INSERT ON Coordinator
FOR EACH ROW
BEGIN
  :NEW.Coordinator_id := SEQ_COORDINATOR.NEXTVAL;
END;
/

-- ============================================================
-- 3. SHELTER
-- ============================================================
CREATE TABLE Shelter (
  Shelter_id        NUMBER PRIMARY KEY,
  Shelter_name      VARCHAR2(100) NOT NULL,
  Total_capacity    NUMBER NOT NULL,
  Curr_capacity     NUMBER DEFAULT 0,
  Critical_patients NUMBER DEFAULT 0,
  Coordinator_id    NUMBER,
  COUNTRY           VARCHAR2(100),
  STATE             VARCHAR2(100),
  DISTRICT          VARCHAR2(100),
  CITY              VARCHAR2(100),
  LATITUDE          NUMBER,
  LONGITUDE         NUMBER,
  CONSTRAINT fk_shelter_coord FOREIGN KEY (Coordinator_id)
    REFERENCES Coordinator(Coordinator_id)
);

CREATE OR REPLACE TRIGGER trg_shelter_id
BEFORE INSERT ON Shelter
FOR EACH ROW
BEGIN
  :NEW.Shelter_id := SEQ_SHELTER.NEXTVAL;
END;
/

-- ============================================================
-- 4. CAMP
-- (LOCATION column renamed to BLOCK as per alteration)
-- ============================================================
CREATE TABLE Camp (
  Camp_id        NUMBER PRIMARY KEY,
  Camp_name      VARCHAR2(100) NOT NULL,
  Block          VARCHAR2(200),
  Shelter_id     NUMBER NOT NULL,
  Curr_capacity  NUMBER DEFAULT 0,
  Total_capacity NUMBER NOT NULL,
  CONSTRAINT fk_camp_shelter FOREIGN KEY (Shelter_id)
    REFERENCES Shelter(Shelter_id)
);

CREATE OR REPLACE TRIGGER trg_camp_id
BEFORE INSERT ON Camp
FOR EACH ROW
BEGIN
  :NEW.Camp_id := SEQ_CAMP.NEXTVAL;
END;
/

-- ============================================================
-- 5. DOCTOR
-- ============================================================
CREATE TABLE Doctor (
  Doctor_id      NUMBER PRIMARY KEY,
  name           VARCHAR2(100) NOT NULL,
  Specialization VARCHAR2(100),
  Salary         NUMBER(10,2),
  HoursPerWeek   NUMBER,
  HireDate       DATE,
  Shelter_id     NUMBER,
  Coordinator_id NUMBER,
  Email          VARCHAR2(20),
  Contact_no     VARCHAR2(11),
  CONSTRAINT fk_doctor_shelter FOREIGN KEY (Shelter_id)
    REFERENCES Shelter(Shelter_id),
  CONSTRAINT fk_doctor_coord FOREIGN KEY (Coordinator_id)
    REFERENCES Coordinator(Coordinator_id)
);

CREATE OR REPLACE TRIGGER trg_doctor_id
BEFORE INSERT ON Doctor
FOR EACH ROW
BEGIN
  :NEW.Doctor_id := SEQ_DOCTOR.NEXTVAL;
END;
/

-- ============================================================
-- 6. REFUGEE
-- ============================================================
CREATE TABLE Refugee (
  Refugee_id    NUMBER PRIMARY KEY,
  name          VARCHAR2(100) NOT NULL,
  DOB           DATE,
  Gender        CHAR(1) CHECK (Gender IN ('M','F','O')),
  Nationality   VARCHAR2(100),
  In_date       DATE DEFAULT SYSDATE,
  Vulnerability VARCHAR2(200),
  Status        VARCHAR2(20) DEFAULT 'ACTIVE'
                CHECK (Status IN ('ACTIVE','RELOCATED','DEPARTED')),
  Has_Family    CHAR(1) DEFAULT 'N' CHECK (Has_Family IN ('Y','N')),
  Shelter_id    NUMBER,
  Camp_id       NUMBER,
  CONSTRAINT fk_refugee_shelter FOREIGN KEY (Shelter_id)
    REFERENCES Shelter(Shelter_id),
  CONSTRAINT fk_refugee_camp FOREIGN KEY (Camp_id)
    REFERENCES Camp(Camp_id)
);

CREATE OR REPLACE TRIGGER trg_refugee_id
BEFORE INSERT ON Refugee
FOR EACH ROW
BEGIN
  :NEW.Refugee_id := SEQ_REFUGEE.NEXTVAL;
END;
/

-- ============================================================
-- 7. REFUGEE_CONTACT
-- ============================================================
CREATE TABLE Refugee_Contact (
  Contact_id NUMBER PRIMARY KEY,
  Refugee_id NUMBER NOT NULL,
  Relation   VARCHAR2(50),
  Email      VARCHAR2(100),
  Phone      VARCHAR2(20),
  CONSTRAINT fk_contact_refugee FOREIGN KEY (Refugee_id)
    REFERENCES Refugee(Refugee_id) ON DELETE CASCADE
);

CREATE OR REPLACE TRIGGER trg_contact_id
BEFORE INSERT ON Refugee_Contact
FOR EACH ROW
BEGIN
  :NEW.Contact_id := SEQ_CONTACT.NEXTVAL;
END;
/

-- ============================================================
-- 8. REFUGEE_FAMILY
-- (PK changed to composite: Refugee_id + Ref_Head_id)
-- ============================================================
CREATE TABLE Refugee_Family (
  Refugee_id  NUMBER NOT NULL,
  Ref_Head_id NUMBER,
  Relation    VARCHAR2(50),
  CONSTRAINT pk_refugee_family PRIMARY KEY (Refugee_id, Ref_Head_id),
  CONSTRAINT fk_family_refugee FOREIGN KEY (Refugee_id)
    REFERENCES Refugee(Refugee_id) ON DELETE CASCADE,
  CONSTRAINT fk_family_head FOREIGN KEY (Ref_Head_id)
    REFERENCES Refugee(Refugee_id)
);

-- ============================================================
-- 9. MEDICAL_RECORD
-- ============================================================
CREATE TABLE Medical_Record (
  Record_id   NUMBER PRIMARY KEY,
  Refugee_id  NUMBER NOT NULL,
  Record_date DATE DEFAULT SYSDATE,
  Doctor_id   NUMBER,
  Diagnosis   VARCHAR2(300),
  Treatment   VARCHAR2(300),
  Is_Critical CHAR(1) DEFAULT 'N' CHECK (Is_Critical IN ('Y','N')),
  CONSTRAINT fk_medrec_refugee FOREIGN KEY (Refugee_id)
    REFERENCES Refugee(Refugee_id) ON DELETE CASCADE,
  CONSTRAINT fk_medrec_doctor FOREIGN KEY (Doctor_id)
    REFERENCES Doctor(Doctor_id)
);

CREATE OR REPLACE TRIGGER trg_medrec_id
BEFORE INSERT ON Medical_Record
FOR EACH ROW
BEGIN
  :NEW.Record_id := SEQ_MEDREC.NEXTVAL;
END;
/

-- ============================================================
-- 10. INVENTORY
-- ============================================================
CREATE TABLE Inventory (
  Product_id   NUMBER PRIMARY KEY,
  Product_name VARCHAR2(100) NOT NULL,
  Category     VARCHAR2(20) CHECK (Category IN ('FOOD','MEDICINE','CLOTHES','OTHER')),
  Shelter_id   NUMBER,
  Quantity     NUMBER DEFAULT 0,
  In_date      DATE DEFAULT SYSDATE,
  Exp_date     DATE,
  Low_alert    NUMBER DEFAULT 10,
  CONSTRAINT fk_inventory_shelter FOREIGN KEY (Shelter_id)
    REFERENCES Shelter(Shelter_id)
);

CREATE OR REPLACE TRIGGER trg_inventory_id
BEFORE INSERT ON Inventory
FOR EACH ROW
BEGIN
  :NEW.Product_id := SEQ_INVENTORY.NEXTVAL;
END;
/

-- ============================================================
-- 11. VOLUNTEER
-- ============================================================
CREATE TABLE Volunteer (
  Volunteer_id      NUMBER PRIMARY KEY,
  name              VARCHAR2(100) NOT NULL,
  Shelter_id        NUMBER,
  Phone             VARCHAR2(20),
  Email             VARCHAR2(100) UNIQUE,
  Emergency_contact VARCHAR2(20),
  Org_id            NUMBER,
  Hours             NUMBER DEFAULT 0,
  Status            VARCHAR2(20) DEFAULT 'ACTIVE'
                    CHECK (Status IN ('ACTIVE','INACTIVE','ON_LEAVE')),
  CONSTRAINT fk_volunteer_shelter FOREIGN KEY (Shelter_id)
    REFERENCES Shelter(Shelter_id),
  CONSTRAINT fk_volunteer_org FOREIGN KEY (Org_id)
    REFERENCES Organization(Org_id)
);

CREATE OR REPLACE TRIGGER trg_volunteer_id
BEFORE INSERT ON Volunteer
FOR EACH ROW
BEGIN
  :NEW.Volunteer_id := SEQ_VOLUNTEER.NEXTVAL;
END;
/

-- ============================================================
-- 12. INCIDENT_REPORT
-- ============================================================
CREATE TABLE Incident_Report (
  Incident_id   NUMBER PRIMARY KEY,
  Shelter_id    NUMBER,
  Refugee_id    NUMBER,
  Volunteer_id  NUMBER,
  Date_reported DATE DEFAULT SYSDATE,
  Description   VARCHAR2(500),
  Severity      VARCHAR2(20) CHECK (Severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
  CONSTRAINT fk_incident_shelter FOREIGN KEY (Shelter_id)
    REFERENCES Shelter(Shelter_id),
  CONSTRAINT fk_incident_refugee FOREIGN KEY (Refugee_id)
    REFERENCES Refugee(Refugee_id),
  CONSTRAINT fk_incident_volunteer FOREIGN KEY (Volunteer_id)
    REFERENCES Volunteer(Volunteer_id)
);

CREATE OR REPLACE TRIGGER trg_incident_id
BEFORE INSERT ON Incident_Report
FOR EACH ROW
BEGIN
  :NEW.Incident_id := SEQ_INCIDENT.NEXTVAL;
END;
/

-- ============================================================
-- 13. MONETARY_DONATIONS
-- ============================================================
CREATE TABLE Monetary_Donations (
  Donation_id  NUMBER PRIMARY KEY,
  Donor_name   VARCHAR2(100),
  Org_id       NUMBER,
  Amount       NUMBER(12,2) NOT NULL,
  Donated_date DATE DEFAULT SYSDATE,
  Purpose      VARCHAR2(20) CHECK (Purpose IN ('FOOD','MEDICINE','SHELTER','GENERAL')),
  CONSTRAINT fk_donation_org FOREIGN KEY (Org_id)
    REFERENCES Organization(Org_id)
);

CREATE OR REPLACE TRIGGER trg_donation_id
BEFORE INSERT ON Monetary_Donations
FOR EACH ROW
BEGIN
  :NEW.Donation_id := SEQ_DONATION.NEXTVAL;
END;
/

-- ============================================================
-- 14. AID_DISTRIBUTION
-- ============================================================
CREATE TABLE AID_DISTRIBUTION (
  Distribution_id   NUMBER PRIMARY KEY,
  Refugee_id        NUMBER NOT NULL,
  Shelter_id        NUMBER NOT NULL,
  Item_name         VARCHAR2(50) NOT NULL,
  Quantity          NUMBER NOT NULL,
  Distribution_date DATE DEFAULT SYSDATE,
  Volunteer_id      NUMBER,
  Status            VARCHAR2(20) DEFAULT 'Pending'
                    CHECK (Status IN ('Pending','Delivered')),
  CONSTRAINT fk_aid_refugee  FOREIGN KEY (Refugee_id)  REFERENCES Refugee(Refugee_id),
  CONSTRAINT fk_aid_shelter  FOREIGN KEY (Shelter_id)  REFERENCES Shelter(Shelter_id),
  CONSTRAINT fk_aid_volunteer FOREIGN KEY (Volunteer_id) REFERENCES Volunteer(Volunteer_id)
);

CREATE OR REPLACE TRIGGER trg_aid_id
BEFORE INSERT ON AID_DISTRIBUTION
FOR EACH ROW
BEGIN
  :NEW.Distribution_id := SEQ_AID.NEXTVAL;
END;
/

-- ============================================================
-- 15. USERS
-- ============================================================
CREATE TABLE Users (
  User_id        NUMBER PRIMARY KEY,
  Username       VARCHAR2(50) UNIQUE NOT NULL,
  Email          VARCHAR2(50) UNIQUE,
  Password       VARCHAR2(255) NOT NULL,
  Role           VARCHAR2(20) CHECK (Role IN ('Admin','Coordinator','Doctor','Volunteer')),
  Coordinator_id NUMBER,
  Doctor_id      NUMBER,
  Volunteer_id   NUMBER,
  Created_at     DATE DEFAULT SYSDATE,
  CONSTRAINT fk_user_coord     FOREIGN KEY (Coordinator_id) REFERENCES Coordinator(Coordinator_id),
  CONSTRAINT fk_user_doctor    FOREIGN KEY (Doctor_id)      REFERENCES Doctor(Doctor_id),
  CONSTRAINT fk_user_volunteer FOREIGN KEY (Volunteer_id)   REFERENCES Volunteer(Volunteer_id),
  CONSTRAINT single_role_id CHECK (
    (Doctor_id IS NOT NULL AND Volunteer_id IS NULL AND Coordinator_id IS NULL) OR
    (Doctor_id IS NULL AND Volunteer_id IS NOT NULL AND Coordinator_id IS NULL) OR
    (Doctor_id IS NULL AND Volunteer_id IS NULL AND Coordinator_id IS NOT NULL) OR
    (Doctor_id IS NULL AND Volunteer_id IS NULL AND Coordinator_id IS NULL)
  )
);

CREATE OR REPLACE TRIGGER trg_users_id
BEFORE INSERT ON Users
FOR EACH ROW
BEGIN
  :NEW.User_id := SEQ_USERS.NEXTVAL;
END;
/

-- ============================================================
-- CAPACITY TRIGGERS
-- ============================================================

-- Shelter capacity on refugee insert/delete
CREATE OR REPLACE TRIGGER trg_shelter_capacity
AFTER INSERT OR DELETE ON Refugee
FOR EACH ROW
BEGIN
  IF INSERTING AND :NEW.Shelter_id IS NOT NULL THEN
    UPDATE Shelter SET Curr_capacity = Curr_capacity + 1
    WHERE Shelter_id = :NEW.Shelter_id;
  ELSIF DELETING AND :OLD.Shelter_id IS NOT NULL THEN
    UPDATE Shelter SET Curr_capacity = Curr_capacity - 1
    WHERE Shelter_id = :OLD.Shelter_id;
  END IF;
END;
/

-- Camp capacity on refugee insert/delete
CREATE OR REPLACE TRIGGER trg_camp_capacity
AFTER INSERT OR DELETE ON Refugee
FOR EACH ROW
BEGIN
  IF INSERTING AND :NEW.Camp_id IS NOT NULL THEN
    UPDATE Camp SET Curr_capacity = Curr_capacity + 1
    WHERE Camp_id = :NEW.Camp_id;
  ELSIF DELETING AND :OLD.Camp_id IS NOT NULL THEN
    UPDATE Camp SET Curr_capacity = Curr_capacity - 1
    WHERE Camp_id = :OLD.Camp_id;
  END IF;
END;
/

-- Shelter capacity when refugee is reassigned
CREATE OR REPLACE TRIGGER trg_shelter_capacity_update
AFTER UPDATE OF Shelter_id ON Refugee
FOR EACH ROW
BEGIN
  IF :OLD.Shelter_id IS NOT NULL THEN
    UPDATE Shelter SET Curr_capacity = Curr_capacity - 1
    WHERE Shelter_id = :OLD.Shelter_id;
  END IF;
  IF :NEW.Shelter_id IS NOT NULL THEN
    UPDATE Shelter SET Curr_capacity = Curr_capacity + 1
    WHERE Shelter_id = :NEW.Shelter_id;
  END IF;
END;
/

-- Camp capacity when refugee is reassigned
CREATE OR REPLACE TRIGGER trg_camp_capacity_update
AFTER UPDATE OF Camp_id ON Refugee
FOR EACH ROW
BEGIN
  IF :OLD.Camp_id IS NOT NULL THEN
    UPDATE Camp SET Curr_capacity = Curr_capacity - 1
    WHERE Camp_id = :OLD.Camp_id;
  END IF;
  IF :NEW.Camp_id IS NOT NULL THEN
    UPDATE Camp SET Curr_capacity = Curr_capacity + 1
    WHERE Camp_id = :NEW.Camp_id;
  END IF;
END;
/

-- Critical patients count in Shelter (compound trigger to avoid mutating table)
CREATE OR REPLACE TRIGGER trg_critical_patients
FOR INSERT OR UPDATE OF Is_Critical ON Medical_Record
COMPOUND TRIGGER

  TYPE t_shelter_ids IS TABLE OF NUMBER INDEX BY PLS_INTEGER;
  v_shelters t_shelter_ids;
  v_idx      PLS_INTEGER := 0;

  AFTER EACH ROW IS
    v_shelter_id NUMBER;
  BEGIN
    SELECT Shelter_id INTO v_shelter_id
    FROM Refugee
    WHERE Refugee_id = :NEW.Refugee_id;

    IF v_shelter_id IS NOT NULL THEN
      v_idx := v_idx + 1;
      v_shelters(v_idx) := v_shelter_id;
    END IF;
  END AFTER EACH ROW;

  AFTER STATEMENT IS
  BEGIN
    FOR i IN 1 .. v_shelters.COUNT LOOP
      UPDATE Shelter
      SET Critical_patients = (
        SELECT COUNT(*)
        FROM Medical_Record m
        JOIN Refugee r ON m.Refugee_id = r.Refugee_id
        WHERE r.Shelter_id = v_shelters(i)
        AND m.Is_Critical = 'Y'
      )
      WHERE Shelter_id = v_shelters(i);
    END LOOP;
  END AFTER STATEMENT;

END trg_critical_patients;
/

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_refugee_shelter   ON Refugee(Shelter_id);
CREATE INDEX idx_refugee_camp      ON Refugee(Camp_id);
CREATE INDEX idx_refugee_status    ON Refugee(Status);
CREATE INDEX idx_medrec_refugee    ON Medical_Record(Refugee_id);
CREATE INDEX idx_medrec_critical   ON Medical_Record(Is_Critical);
CREATE INDEX idx_inventory_cat     ON Inventory(Category);
CREATE INDEX idx_inventory_low     ON Inventory(Quantity);
CREATE INDEX idx_incident_shelter  ON Incident_Report(Shelter_id);
CREATE INDEX idx_incident_severity ON Incident_Report(Severity);
CREATE INDEX idx_org_name          ON Organization(name);

-- ============================================================
-- VIEWS
-- ============================================================

CREATE OR REPLACE VIEW v_critical_patients AS
SELECT r.Refugee_id, r.name AS Refugee_name, r.Nationality,
       m.Record_id, m.Diagnosis, m.Treatment, m.Record_date,
       d.name AS Doctor_name, d.Specialization, s.Shelter_name
FROM Medical_Record m
JOIN Refugee r ON m.Refugee_id = r.Refugee_id
JOIN Doctor  d ON m.Doctor_id  = d.Doctor_id
JOIN Shelter s ON r.Shelter_id = s.Shelter_id
WHERE m.Is_Critical = 'Y'
ORDER BY m.Record_date DESC;

CREATE OR REPLACE VIEW v_low_stock AS
SELECT i.Product_id, i.Product_name, i.Category,
       i.Quantity, i.Low_alert,
       i.Quantity - i.Low_alert AS Stock_deficit,
       s.Shelter_name, i.Exp_date
FROM Inventory i
JOIN Shelter s ON i.Shelter_id = s.Shelter_id
WHERE i.Quantity <= i.Low_alert
ORDER BY i.Category, i.Quantity;

CREATE OR REPLACE VIEW v_shelter_summary AS
SELECT s.Shelter_id, s.Shelter_name,
       s.Total_capacity, s.Curr_capacity,
       s.Total_capacity - s.Curr_capacity AS Available_space,
       ROUND((s.Curr_capacity / NULLIF(s.Total_capacity,0)) * 100, 1) AS Occupancy_pct,
       s.Critical_patients, c.Coordinator_name
FROM Shelter s
LEFT JOIN Coordinator c ON s.Coordinator_id = c.Coordinator_id;

CREATE OR REPLACE VIEW v_refugee_profile AS
SELECT r.Refugee_id, r.name, r.DOB,
       TRUNC(MONTHS_BETWEEN(SYSDATE, r.DOB)/12) AS Age,
       r.Gender, r.Nationality, r.In_date,
       r.Vulnerability, r.Status, r.Has_Family,
       s.Shelter_id, s.Shelter_name,
       camp.Camp_id, camp.Camp_name
FROM Refugee r
LEFT JOIN Shelter s    ON r.Shelter_id = s.Shelter_id
LEFT JOIN Camp    camp ON r.Camp_id    = camp.Camp_id;

CREATE OR REPLACE VIEW v_donation_summary AS
SELECT NVL(o.name, md.Donor_name) AS Donor,
       SUM(md.Amount)             AS Total_donated,
       COUNT(*)                   AS Num_donations,
       MAX(md.Donated_date)       AS Last_donation
FROM Monetary_Donations md
LEFT JOIN Organization o ON md.Org_id = o.Org_id
GROUP BY NVL(o.name, md.Donor_name)
ORDER BY Total_donated DESC;

CREATE OR REPLACE VIEW v_incident_summary AS
SELECT i.Incident_id, i.Date_reported, i.Severity, i.Description,
       s.Shelter_name, r.name AS Refugee_name, v.name AS Volunteer_name
FROM Incident_Report i
LEFT JOIN Shelter   s ON i.Shelter_id   = s.Shelter_id
LEFT JOIN Refugee   r ON i.Refugee_id   = r.Refugee_id
LEFT JOIN Volunteer v ON i.Volunteer_id = v.Volunteer_id
ORDER BY i.Date_reported DESC;

CREATE OR REPLACE VIEW v_volunteer_report AS
SELECT v.Volunteer_id, v.name, v.Hours, v.Status,
       s.Shelter_name, o.name AS Organization
FROM Volunteer v
LEFT JOIN Shelter      s ON v.Shelter_id = s.Shelter_id
LEFT JOIN Organization o ON v.Org_id     = o.Org_id
ORDER BY v.Hours DESC;

CREATE OR REPLACE VIEW v_camp_report AS
SELECT c.Camp_id, c.Camp_name, c.Block,
       c.Total_capacity, c.Curr_capacity,
       c.Total_capacity - c.Curr_capacity AS Available,
       ROUND((c.Curr_capacity / NULLIF(c.Total_capacity,0)) * 100, 1) AS Occupancy_pct,
       s.Shelter_name
FROM Camp c
JOIN Shelter s ON c.Shelter_id = s.Shelter_id
ORDER BY Occupancy_pct DESC;

-- ============================================================
-- STORED PROCEDURES
-- ============================================================

CREATE OR REPLACE PROCEDURE CREATE_USER (
    p_username       IN VARCHAR2,
    p_email          IN VARCHAR2,
    p_password       IN VARCHAR2,
    p_role           IN VARCHAR2,
    p_doctor_id      IN NUMBER DEFAULT NULL,
    p_volunteer_id   IN NUMBER DEFAULT NULL,
    p_coordinator_id IN NUMBER DEFAULT NULL
)
AS
BEGIN
  INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE, DOCTOR_ID, VOLUNTEER_ID, COORDINATOR_ID)
  VALUES (p_username, p_email, p_password, p_role, p_doctor_id, p_volunteer_id, p_coordinator_id);
  COMMIT;
END;
/

CREATE OR REPLACE PROCEDURE REGISTER_REFUGEE_ADMIN (
    ref_id          OUT NUMBER,
    ref_name        IN  VARCHAR2,
    r_dob           IN  DATE,
    r_gen           IN  CHAR,
    r_nationality   IN  VARCHAR2,
    r_in_date       IN  DATE    DEFAULT SYSDATE,
    r_vulnerability IN  VARCHAR2 DEFAULT NULL,
    r_fam           IN  CHAR    DEFAULT 'N'
)
AS
BEGIN
  INSERT INTO Refugee (Name, DOB, Gender, Nationality, In_date, Vulnerability, Has_Family)
  VALUES (ref_name, r_dob, r_gen, r_nationality, r_in_date, r_vulnerability, r_fam)
  RETURNING Refugee_id INTO ref_id;
END;
/

CREATE OR REPLACE PROCEDURE REGISTER_REFUGEE_COORDINATOR (
    ref_id          OUT NUMBER,
    ref_name        IN  VARCHAR2,
    r_dob           IN  DATE,
    r_gen           IN  CHAR,
    r_nationality   IN  VARCHAR2,
    r_in_date       IN  DATE    DEFAULT SYSDATE,
    r_vulnerability IN  VARCHAR2 DEFAULT NULL,
    r_fam           IN  CHAR    DEFAULT 'N',
    r_shelterID     IN  NUMBER
)
AS
BEGIN
  INSERT INTO Refugee (Name, DOB, Gender, Nationality, In_date, Vulnerability, Has_Family, Shelter_id)
  VALUES (ref_name, r_dob, r_gen, r_nationality, r_in_date, r_vulnerability, r_fam, r_shelterID)
  RETURNING Refugee_id INTO ref_id;
END;
/

CREATE OR REPLACE PROCEDURE ASSIGN_SHELTER_TO_REFUGEE (
    ref_id      IN NUMBER,
    r_ShelterID IN NUMBER
)
AS
  v_count INT := 0;
BEGIN
  UPDATE REFUGEE SET Shelter_id = r_ShelterID WHERE Refugee_id = ref_id;
  v_count := SQL%ROWCOUNT;
  IF v_count = 0 THEN
    RAISE_APPLICATION_ERROR(-20001, 'Invalid refugee ID');
  END IF;
END;
/

CREATE OR REPLACE PROCEDURE ASSIGN_CAMP_TO_REFUGEE (
    ref_id   IN NUMBER,
    r_campID IN NUMBER
)
AS
  v_count INT := 0;
BEGIN
  UPDATE REFUGEE SET Camp_id = r_campID WHERE Refugee_id = ref_id;
  v_count := SQL%ROWCOUNT;
  IF v_count = 0 THEN
    RAISE_APPLICATION_ERROR(-20001, 'Invalid refugee ID');
  END IF;
END;
/

CREATE OR REPLACE PROCEDURE REFUGEE_DEPARTED (
    ref_id IN NUMBER
)
AS
  v_count INT := 0;
BEGIN
  UPDATE REFUGEE SET Status = 'DEPARTED' WHERE Refugee_id = ref_id;
  v_count := SQL%ROWCOUNT;
  IF v_count = 0 THEN
    RAISE_APPLICATION_ERROR(-20001, 'Invalid refugee ID');
  END IF;
END;
/

CREATE OR REPLACE PROCEDURE GET_REFUGEE_BY_ID (
    ref_id          IN  NUMBER,
    ref_name        OUT VARCHAR2,
    r_dob           OUT DATE,
    r_gen           OUT CHAR,
    r_nationality   OUT VARCHAR2,
    r_in_date       OUT DATE,
    r_vulnerability OUT VARCHAR2,
    r_fam           OUT CHAR,
    r_shelterID     OUT NUMBER,
    r_campID        OUT NUMBER,
    r_shelName      OUT VARCHAR2,
    r_campName      OUT VARCHAR2,
    r_status        OUT VARCHAR2
)
AS
BEGIN
  SELECT Name, DOB, Gender, Nationality, In_date, Vulnerability,
         Status, Has_Family, Shelter_id, Camp_id, Shelter_name, Camp_name
  INTO   ref_name, r_dob, r_gen, r_nationality, r_in_date, r_vulnerability,
         r_status, r_fam, r_shelterID, r_campID, r_shelName, r_campName
  FROM   v_refugee_profile
  WHERE  Refugee_id = ref_id;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RAISE_APPLICATION_ERROR(-20001, 'Invalid Refugee ID');
END;
/

CREATE OR REPLACE PROCEDURE GET_REFUGEE_BY_ID_COORDINATOR (
    ref_id          IN  NUMBER,
    ref_name        OUT VARCHAR2,
    r_dob           OUT DATE,
    r_gen           OUT CHAR,
    r_nationality   OUT VARCHAR2,
    r_in_date       OUT DATE,
    r_vulnerability OUT VARCHAR2,
    r_fam           OUT CHAR,
    r_shelterID     IN  NUMBER,
    r_campID        OUT NUMBER,
    r_campName      OUT VARCHAR2,
    r_status        OUT VARCHAR2
)
AS
BEGIN
  SELECT Name, DOB, Gender, Nationality, In_date, Vulnerability,
         Status, Has_Family, Camp_id, Camp_name
  INTO   ref_name, r_dob, r_gen, r_nationality, r_in_date, r_vulnerability,
         r_status, r_fam, r_campID, r_campName
  FROM   v_refugee_profile
  WHERE  Shelter_id = r_shelterID AND Refugee_id = ref_id;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RAISE_APPLICATION_ERROR(-20001, 'Invalid Refugee ID');
END;
/

-- ============================================================
-- SAMPLE DATA
-- ============================================================

INSERT INTO Organization (name, phone, email) VALUES ('UNHCR Pakistan',        '+92-51-2604781', 'info@unhcr.pk');
INSERT INTO Organization (name, phone, email) VALUES ('Red Crescent Society',  '+92-21-3568900', 'contact@redcrescent.pk');
INSERT INTO Organization (name, phone, email) VALUES ('Save the Children',     '+92-51-8447700', 'pk@savethechildren.org');
INSERT INTO Organization (name, phone, email) VALUES ('Edhi Foundation',       '+92-21-3245000', 'info@edhi.org');
INSERT INTO Organization (name, phone, email) VALUES ('Islamic Relief Pakistan','+92-42-3576211', 'pk@islamicrelief.org');
COMMIT;

INSERT INTO Coordinator (Coordinator_name, Phone, Email) VALUES ('Ahmed Raza',    '+92-300-1234567', 'ahmed.raza@shelter.org');
INSERT INTO Coordinator (Coordinator_name, Phone, Email) VALUES ('Sara Khan',     '+92-301-2345678', 'sara.khan@shelter.org');
INSERT INTO Coordinator (Coordinator_name, Phone, Email) VALUES ('Bilal Hussain', '+92-302-3456789', 'bilal.hussain@shelter.org');
INSERT INTO Coordinator (Coordinator_name, Phone, Email) VALUES ('Nadia Iqbal',   '+92-303-4567890', 'nadia.iqbal@shelter.org');
INSERT INTO Coordinator (Coordinator_name, Phone, Email) VALUES ('Tariq Mehmood', '+92-304-5678901', 'tariq.mehmood@shelter.org');
COMMIT;

-- NOTE: Shelter Curr_capacity is managed by triggers on Refugee inserts.
-- Setting to 0 here; triggers will update automatically when refugees are inserted.
INSERT INTO Shelter (Shelter_name, Total_capacity, Curr_capacity, Critical_patients, Coordinator_id) VALUES ('Al-Noor Shelter',      500, 0, 0, 1);
INSERT INTO Shelter (Shelter_name, Total_capacity, Curr_capacity, Critical_patients, Coordinator_id) VALUES ('Hope Haven',           400, 0, 0, 2);
INSERT INTO Shelter (Shelter_name, Total_capacity, Curr_capacity, Critical_patients, Coordinator_id) VALUES ('Karachi Relief Center',600, 0, 0, 3);
INSERT INTO Shelter (Shelter_name, Total_capacity, Curr_capacity, Critical_patients, Coordinator_id) VALUES ('Lahore Safe House',    350, 0, 0, 4);
INSERT INTO Shelter (Shelter_name, Total_capacity, Curr_capacity, Critical_patients, Coordinator_id) VALUES ('Islamabad Aid Camp',   450, 0, 0, 5);
COMMIT;

-- NOTE: Camp IDs and Shelter IDs are auto-generated by sequences starting at 1.
-- After the inserts above, Shelters will have IDs 1-5 and Coordinators 1-5.
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Alpha Block',  'North Wing, Al-Noor',        1, 0, 120);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Beta Block',   'South Wing, Al-Noor',        1, 0, 100);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Green Zone',   'East Side, Hope Haven',      2, 0, 130);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Blue Zone',    'West Side, Hope Haven',      2, 0, 120);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Main Hall A',  'Block A, Karachi RC',        3, 0, 150);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Main Hall B',  'Block B, Karachi RC',        3, 0, 150);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Sector 1',     'North, Lahore Safe House',   4, 0, 100);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Sector 2',     'South, Lahore Safe House',   4, 0, 100);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Zone Red',     'Islamabad Aid Camp',         5, 0, 120);
INSERT INTO Camp (Camp_name, Block, Shelter_id, Curr_capacity, Total_capacity) VALUES ('Zone Blue',    'Islamabad Aid Camp',         5, 0, 130);
COMMIT;

INSERT INTO Doctor (name, Specialization, Salary, HoursPerWeek, HireDate, Shelter_id, Coordinator_id) VALUES ('Dr. Hamid Ali',      'General Medicine', 85000,  48, TO_DATE('2022-03-15','YYYY-MM-DD'), 1, 1);
INSERT INTO Doctor (name, Specialization, Salary, HoursPerWeek, HireDate, Shelter_id, Coordinator_id) VALUES ('Dr. Fatima Zahra',   'Pediatrics',       90000,  40, TO_DATE('2021-07-01','YYYY-MM-DD'), 2, 2);
INSERT INTO Doctor (name, Specialization, Salary, HoursPerWeek, HireDate, Shelter_id, Coordinator_id) VALUES ('Dr. Usman Sheikh',   'Surgery',          110000, 50, TO_DATE('2020-11-20','YYYY-MM-DD'), 3, 3);
INSERT INTO Doctor (name, Specialization, Salary, HoursPerWeek, HireDate, Shelter_id, Coordinator_id) VALUES ('Dr. Ayesha Siddiqui','Gynecology',        95000,  44, TO_DATE('2023-01-10','YYYY-MM-DD'), 4, 4);
INSERT INTO Doctor (name, Specialization, Salary, HoursPerWeek, HireDate, Shelter_id, Coordinator_id) VALUES ('Dr. Kamran Javed',   'Orthopedics',      100000, 45, TO_DATE('2021-05-05','YYYY-MM-DD'), 5, 5);
INSERT INTO Doctor (name, Specialization, Salary, HoursPerWeek, HireDate, Shelter_id, Coordinator_id) VALUES ('Dr. Sana Mirza',     'Dermatology',       80000, 38, TO_DATE('2022-09-12','YYYY-MM-DD'), 1, 1);
INSERT INTO Doctor (name, Specialization, Salary, HoursPerWeek, HireDate, Shelter_id, Coordinator_id) VALUES ('Dr. Zubair Malik',   'Psychiatry',        92000, 42, TO_DATE('2023-03-01','YYYY-MM-DD'), 2, 2);
INSERT INTO Doctor (name, Specialization, Salary, HoursPerWeek, HireDate, Shelter_id, Coordinator_id) VALUES ('Dr. Hina Baig',      'General Medicine',  83000, 40, TO_DATE('2022-06-18','YYYY-MM-DD'), 3, 3);
COMMIT;

-- Refugees: Shelter IDs 1-5, Camp IDs 1-10 (generated above in order)
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Mohammad Yusuf', TO_DATE('1985-04-12','YYYY-MM-DD'), 'M', 'Afghan',   TO_DATE('2023-01-05','YYYY-MM-DD'), 'Chronic illness',       'ACTIVE',    'Y', 1, 1);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Fatima Bibi',    TO_DATE('1990-08-22','YYYY-MM-DD'), 'F', 'Afghan',   TO_DATE('2023-01-05','YYYY-MM-DD'), 'Single mother',         'ACTIVE',    'Y', 1, 1);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Ali Hassan',     TO_DATE('2010-03-15','YYYY-MM-DD'), 'M', 'Syrian',   TO_DATE('2023-02-10','YYYY-MM-DD'), 'Unaccompanied minor',   'ACTIVE',    'N', 1, 2);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Mariam Noor',    TO_DATE('1978-11-30','YYYY-MM-DD'), 'F', 'Somali',   TO_DATE('2023-03-01','YYYY-MM-DD'), 'Elderly, diabetes',     'ACTIVE',    'Y', 2, 3);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Omar Farooq',    TO_DATE('1995-06-18','YYYY-MM-DD'), 'M', 'Afghan',   TO_DATE('2023-03-15','YYYY-MM-DD'), 'PTSD',                  'ACTIVE',    'N', 2, 3);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Halima Juma',    TO_DATE('1988-01-09','YYYY-MM-DD'), 'F', 'Somali',   TO_DATE('2023-04-02','YYYY-MM-DD'), 'Pregnant',              'ACTIVE',    'Y', 2, 4);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Zaid Ibrahim',   TO_DATE('2005-09-25','YYYY-MM-DD'), 'M', 'Iraqi',    TO_DATE('2023-04-20','YYYY-MM-DD'), 'Disability',            'ACTIVE',    'Y', 3, 5);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Khadija Osman',  TO_DATE('1982-12-03','YYYY-MM-DD'), 'F', 'Eritrean', TO_DATE('2023-05-11','YYYY-MM-DD'), 'Malnutrition',          'ACTIVE',    'Y', 3, 5);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Hassan Wali',    TO_DATE('1970-07-14','YYYY-MM-DD'), 'M', 'Afghan',   TO_DATE('2023-05-22','YYYY-MM-DD'), 'Heart condition',       'ACTIVE',    'N', 3, 6);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Amina Tahir',    TO_DATE('2000-02-28','YYYY-MM-DD'), 'F', 'Syrian',   TO_DATE('2023-06-01','YYYY-MM-DD'), 'None',                  'ACTIVE',    'N', 4, 7);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Yusuf Saleh',    TO_DATE('1993-10-17','YYYY-MM-DD'), 'M', 'Sudanese', TO_DATE('2023-06-15','YYYY-MM-DD'), 'Trauma',                'ACTIVE',    'Y', 4, 8);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Ruqayyah Daud',  TO_DATE('1975-05-05','YYYY-MM-DD'), 'F', 'Afghan',   TO_DATE('2023-07-01','YYYY-MM-DD'), 'Elderly',               'ACTIVE',    'Y', 5, 9);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Ibrahim Khalil', TO_DATE('2008-08-19','YYYY-MM-DD'), 'M', 'Iraqi',    TO_DATE('2023-07-10','YYYY-MM-DD'), 'Unaccompanied minor',   'ACTIVE',    'N', 5, 9);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Safia Mohamud',  TO_DATE('1998-03-23','YYYY-MM-DD'), 'F', 'Somali',   TO_DATE('2023-08-05','YYYY-MM-DD'), 'None',                  'RELOCATED', 'N', 5, 10);
INSERT INTO Refugee (name, DOB, Gender, Nationality, In_date, Vulnerability, Status, Has_Family, Shelter_id, Camp_id) VALUES ('Abdul Kareem',   TO_DATE('1965-11-11','YYYY-MM-DD'), 'M', 'Afghan',   TO_DATE('2023-08-20','YYYY-MM-DD'), 'Diabetes, hypertension','ACTIVE',    'Y', 1, 2);
COMMIT;

-- Medical Records: Doctor IDs 1-8, Refugee IDs 1-15 (generated in order)
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (1,  TO_DATE('2023-02-01','YYYY-MM-DD'), 1, 'Hypertension',            'Amlodipine 5mg daily',                     'N');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (2,  TO_DATE('2023-02-15','YYYY-MM-DD'), 2, 'Malnutrition',            'Nutritional supplements, high-calorie diet','Y');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (3,  TO_DATE('2023-03-01','YYYY-MM-DD'), 1, 'Respiratory infection',   'Antibiotics, rest',                        'N');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (4,  TO_DATE('2023-03-10','YYYY-MM-DD'), 3, 'Type 2 Diabetes',         'Metformin, insulin therapy',               'Y');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (5,  TO_DATE('2023-04-05','YYYY-MM-DD'), 7, 'PTSD',                    'Counseling, sertraline',                   'N');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (6,  TO_DATE('2023-04-18','YYYY-MM-DD'), 4, 'Prenatal care',            'Iron supplements, regular checkups',       'N');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (7,  TO_DATE('2023-05-02','YYYY-MM-DD'), 5, 'Fracture - left leg',     'Cast, physiotherapy',                      'N');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (8,  TO_DATE('2023-05-20','YYYY-MM-DD'), 6, 'Severe malnutrition',     'IV nutrition, monitoring',                 'Y');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (9,  TO_DATE('2023-06-01','YYYY-MM-DD'), 1, 'Coronary artery disease', 'Aspirin, beta blocker, rest',              'Y');
INSERT INTO Medical_Record (Refugee_id, Record_date, Doctor_id, Diagnosis, Treatment, Is_Critical) VALUES (15, TO_DATE('2023-08-25','YYYY-MM-DD'), 8, 'Hypertension + Diabetes', 'Combined medication regime',               'Y');
COMMIT;

INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Rice (50kg bags)',         'FOOD',     1, 200,  TO_DATE('2024-01-01','YYYY-MM-DD'), TO_DATE('2025-12-01','YYYY-MM-DD'), 20);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Cooking Oil (5L)',         'FOOD',     1, 150,  TO_DATE('2024-01-01','YYYY-MM-DD'), TO_DATE('2025-06-01','YYYY-MM-DD'), 15);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Paracetamol 500mg',        'MEDICINE', 1, 5000, TO_DATE('2024-01-15','YYYY-MM-DD'), TO_DATE('2026-01-15','YYYY-MM-DD'), 500);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Blankets',                 'CLOTHES',  2, 300,  TO_DATE('2024-02-01','YYYY-MM-DD'), NULL,                              30);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Winter Jackets',           'CLOTHES',  2, 180,  TO_DATE('2024-02-01','YYYY-MM-DD'), NULL,                              20);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('ORS Sachets',              'MEDICINE', 2, 2000, TO_DATE('2024-01-20','YYYY-MM-DD'), TO_DATE('2026-01-20','YYYY-MM-DD'), 200);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Lentils (25kg)',           'FOOD',     3, 120,  TO_DATE('2024-01-05','YYYY-MM-DD'), TO_DATE('2025-09-01','YYYY-MM-DD'), 15);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Antibiotics (Amoxicillin)','MEDICINE', 3, 1500, TO_DATE('2024-02-10','YYYY-MM-DD'), TO_DATE('2026-02-10','YYYY-MM-DD'), 150);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Tents',                    'OTHER',    4, 50,   TO_DATE('2024-01-01','YYYY-MM-DD'), NULL,                              5);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Wheat Flour (20kg)',       'FOOD',     4, 90,   TO_DATE('2024-01-10','YYYY-MM-DD'), TO_DATE('2025-07-01','YYYY-MM-DD'), 10);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Insulin Vials',            'MEDICINE', 5, 300,  TO_DATE('2024-02-01','YYYY-MM-DD'), TO_DATE('2025-08-01','YYYY-MM-DD'), 30);
INSERT INTO Inventory (Product_name, Category, Shelter_id, Quantity, In_date, Exp_date, Low_alert) VALUES ('Children Clothes Set',     'CLOTHES',  5, 250,  TO_DATE('2024-01-25','YYYY-MM-DD'), NULL,                              25);
COMMIT;

INSERT INTO Volunteer (name, Shelter_id, Phone, Email, Emergency_contact, Org_id, Hours, Status) VALUES ('Zara Ahmed',     1, '+92-311-1112222', 'zara.ahmed@vol.org',      '+92-300-9998887', 3, 120, 'ACTIVE');
INSERT INTO Volunteer (name, Shelter_id, Phone, Email, Emergency_contact, Org_id, Hours, Status) VALUES ('Imran Butt',     1, '+92-312-2223333', 'imran.butt@vol.org',      '+92-301-8887776', 4, 95,  'ACTIVE');
INSERT INTO Volunteer (name, Shelter_id, Phone, Email, Emergency_contact, Org_id, Hours, Status) VALUES ('Sobia Nawaz',    2, '+92-313-3334444', 'sobia.nawaz@vol.org',     '+92-302-7776665', 5, 80,  'ACTIVE');
INSERT INTO Volunteer (name, Shelter_id, Phone, Email, Emergency_contact, Org_id, Hours, Status) VALUES ('Faisal Rehman',  2, '+92-314-4445555', 'faisal.rehman@vol.org',   '+92-303-6665554', 1, 60,  'ON_LEAVE');
INSERT INTO Volunteer (name, Shelter_id, Phone, Email, Emergency_contact, Org_id, Hours, Status) VALUES ('Nida Malik',     3, '+92-315-5556666', 'nida.malik@vol.org',      '+92-304-5554443', 2, 145, 'ACTIVE');
INSERT INTO Volunteer (name, Shelter_id, Phone, Email, Emergency_contact, Org_id, Hours, Status) VALUES ('Adeel Chaudhry', 3, '+92-316-6667777', 'adeel.chaudhry@vol.org',  '+92-305-4443332', 3, 30,  'INACTIVE');
INSERT INTO Volunteer (name, Shelter_id, Phone, Email, Emergency_contact, Org_id, Hours, Status) VALUES ('Mehwish Akhtar', 4, '+92-317-7778888', 'mehwish.akhtar@vol.org',  '+92-306-3332221', 4, 110, 'ACTIVE');
INSERT INTO Volunteer (name, Shelter_id, Phone, Email, Emergency_contact, Org_id, Hours, Status) VALUES ('Danish Saeed',   5, '+92-318-8889999', 'danish.saeed@vol.org',    '+92-307-2221110', 5, 75,  'ACTIVE');
COMMIT;

INSERT INTO Monetary_Donations (Donor_name, Org_id, Amount, Donated_date, Purpose) VALUES ('Anonymous',            3, 500000,  TO_DATE('2024-01-10','YYYY-MM-DD'), 'GENERAL');
INSERT INTO Monetary_Donations (Donor_name, Org_id, Amount, Donated_date, Purpose) VALUES ('Ali Enterprises',      4, 250000,  TO_DATE('2024-01-20','YYYY-MM-DD'), 'FOOD');
INSERT INTO Monetary_Donations (Donor_name, Org_id, Amount, Donated_date, Purpose) VALUES ('Karachi Chamber',      5, 750000,  TO_DATE('2024-02-01','YYYY-MM-DD'), 'SHELTER');
INSERT INTO Monetary_Donations (Donor_name, Org_id, Amount, Donated_date, Purpose) VALUES ('Dr. Shahid Trust',     1, 180000,  TO_DATE('2024-02-15','YYYY-MM-DD'), 'MEDICINE');
INSERT INTO Monetary_Donations (Donor_name, Org_id, Amount, Donated_date, Purpose) VALUES ('Lahore Welfare Assoc.',2, 320000,  TO_DATE('2024-03-01','YYYY-MM-DD'), 'FOOD');
INSERT INTO Monetary_Donations (Donor_name, Org_id, Amount, Donated_date, Purpose) VALUES ('Anonymous',            3, 1000000, TO_DATE('2024-03-15','YYYY-MM-DD'), 'GENERAL');
INSERT INTO Monetary_Donations (Donor_name, Org_id, Amount, Donated_date, Purpose) VALUES ('Pak-Gulf Foundation',  4, 420000,  TO_DATE('2024-04-01','YYYY-MM-DD'), 'MEDICINE');
COMMIT;

-- Incident Reports: Volunteer IDs 1-8, Refugee IDs 1-15, Shelter IDs 1-5
INSERT INTO Incident_Report (Shelter_id, Refugee_id, Volunteer_id, Date_reported, Description, Severity) VALUES (1, 3,  1, TO_DATE('2023-03-05','YYYY-MM-DD'), 'Unaccompanied minor found wandering outside shelter perimeter at night.', 'HIGH');
INSERT INTO Incident_Report (Shelter_id, Refugee_id, Volunteer_id, Date_reported, Description, Severity) VALUES (2, 5,  3, TO_DATE('2023-04-10','YYYY-MM-DD'), 'Refugee experienced severe panic attack in common area.',                  'MEDIUM');
INSERT INTO Incident_Report (Shelter_id, Refugee_id, Volunteer_id, Date_reported, Description, Severity) VALUES (3, 9,  5, TO_DATE('2023-06-05','YYYY-MM-DD'), 'Refugee collapsed due to cardiac episode, emergency medical care provided.','CRITICAL');
INSERT INTO Incident_Report (Shelter_id, Refugee_id, Volunteer_id, Date_reported, Description, Severity) VALUES (1, 15, 2, TO_DATE('2023-09-01','YYYY-MM-DD'), 'Refugee reported chest pain, transferred to hospital.',                    'CRITICAL');
INSERT INTO Incident_Report (Shelter_id, Refugee_id, Volunteer_id, Date_reported, Description, Severity) VALUES (4, 10, 7, TO_DATE('2023-06-20','YYYY-MM-DD'), 'Minor altercation between two refugees over food distribution.',            'LOW');
INSERT INTO Incident_Report (Shelter_id, Refugee_id, Volunteer_id, Date_reported, Description, Severity) VALUES (5, 12, 8, TO_DATE('2023-07-15','YYYY-MM-DD'), 'Elderly refugee fell in bathroom, minor injury reported.',                 'MEDIUM');
COMMIT;

-- Aid Distribution: Refugee IDs 1-15, Shelter IDs 1-5
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (1,  1, 'Rice',                   10, TO_DATE('2024-01-15','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (2,  1, 'Nutritional Supplements',  5, TO_DATE('2024-01-15','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (3,  1, 'Blanket',                  2, TO_DATE('2024-01-20','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (4,  2, 'Insulin',                  3, TO_DATE('2024-01-22','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (5,  2, 'Paracetamol',             20, TO_DATE('2024-02-01','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (6,  3, 'ORS Sachets',             10, TO_DATE('2024-02-05','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (7,  3, 'Winter Jacket',            1, TO_DATE('2024-02-10','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (8,  3, 'Cooking Oil',              2, TO_DATE('2024-02-15','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (9,  3, 'Antibiotics',             14, TO_DATE('2024-02-20','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (10, 4, 'Wheat Flour',              5, TO_DATE('2024-03-01','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (11, 4, 'Blanket',                  2, TO_DATE('2024-03-05','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (12, 5, 'ORS Sachets',              5, TO_DATE('2024-03-10','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (13, 5, 'Rice',                     8, TO_DATE('2024-03-15','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (14, 5, 'Winter Jacket',            1, TO_DATE('2024-03-20','YYYY-MM-DD'));
INSERT INTO AID_DISTRIBUTION (Refugee_id, Shelter_id, Item_name, Quantity, Distribution_date) VALUES (15, 1, 'Insulin',                  4, TO_DATE('2024-03-25','YYYY-MM-DD'));
COMMIT;


INSERT INTO Coordinator (Coordinator_name, Phone, Email) 
VALUES ('Anshrah', '+92-300-0000000', 'anshrah@shelter.org');
COMMIT;

EXEC CREATE_USER('daneya', 'daneya@admin.com', '123', 'ADMIN');
EXEC CREATE_USER('anshrah', 'anshrah@shelter.org', '123', 'COORDINATOR', NULL, NULL, 6);


COMMIT;

DELETE FROM USERS WHERE USERNAME IN ('daneya', 'anshrah');
COMMIT;


INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE) 
VALUES ('daneya', 'daneya@admin.com', '$2b$10$0InXrMJmibWsF.UE2dWfdORXUxdt2aS2z0o5cphO9IQEBgssmD3gq', 'ADMIN');

INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE, COORDINATOR_ID) 
VALUES ('anshrah', 'anshrah@shelter.org', '$2b$10$0InXrMJmibWsF.UE2dWfdORXUxdt2aS2z0o5cphO9IQEBgssmD3gq', 'COORDINATOR', 6);

COMMIT;
UPDATE SHELTER SET COORDINATOR_ID = 6 WHERE SHELTER_ID = 1;
COMMIT;



INSERT INTO Coordinator (Coordinator_name, Phone, Email) 
VALUES ('Test Coordinator', '+92-300-1111111', 'test.coord@shelter.org');
COMMIT;


UPDATE SHELTER SET COORDINATOR_ID= 7 WHERE SHELTER_ID = 2;
COMMIT;

INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE, COORDINATOR_ID)
VALUES ('testcoord', 'test.coord@shelter.org', '$2b$10$0InXrMJmibWsF.UE2dWfdORXUxdt2aS2z0o5cphO9IQEBgssmD3gq', 'COORDINATOR', 7);
COMMIT;

SELECT USER_ID, USERNAME, EMAIL, PASSWORD, ROLE, COORDINATOR_ID 
FROM USERS 
WHERE USERNAME = 'testcoord';