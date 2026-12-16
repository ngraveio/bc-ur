import UREncoder from "../src/urEncoder";
import URDecoder from "../src/urDecoder";
import bytewords from "../src/bytewords";
import { FountainEncoderPart } from "../src/fountainEncoder";
import { makeMessageUR } from "./utils";

describe('UR', () => {
  test('encode/decode single part ur', () => {
    const message = makeMessageUR(50);
    const encoded = UREncoder.encodeSinglePart(message);
    const expected = "ur:bytes/hdeymejtswhhylkepmykhhtsytsnoyoyaxaedsuttydmmhhpktpmsrjtgwdpfnsboxgwlbaawzuefywkdplrsrjynbvygabwjldapfcsdwkbrkch";

    expect(encoded).toBe(expected);

    const decoded = URDecoder.decode(encoded);

    expect(decoded.equals(message)).toBe(true);
  });

  test('encode/decode multi part ur', () => {
    const message = makeMessageUR(32767);
    const maxFragmentLength = 1000;
    const firstSeqNum = 100;
    const encoder = new UREncoder(message, maxFragmentLength, firstSeqNum);
    const decoder = new URDecoder();

    do {
      const part = encoder.nextPart();
      decoder.receivePart(part);
    } while (!decoder.isComplete())

    if (decoder.isSuccess()) {
      expect(decoder.resultUR().equals(message)).toBe(true);
    }
    else {
      console.log('decoder.resultError()', decoder.resultError());
      expect(false);
    }
  });

  describe('Declared part count', () => {
    const partOf = (seqLength: number) => {
      const part = new FountainEncoderPart(1, seqLength, 100, 1, Buffer.from([1]));

      return `ur:bytes/1-${seqLength}/${bytewords.encode(part.cbor().toString('hex'), bytewords.STYLES.MINIMAL)}`;
    }

    test('takes a part of 10,000 and no more', () => {
      const decoder = new URDecoder();

      expect(decoder.receivePart(partOf(10000))).toBe(true);
      expect(decoder.expectedPartCount()).toBe(10000);
      expect(() => new URDecoder().receivePart(partOf(10001))).toThrow('Invalid Sequence Component');
      expect(() => new URDecoder().receivePart(partOf(4294967295))).toThrow('Invalid Sequence Component');
    });

    test('takes another limit', () => {
      expect(new URDecoder(undefined, undefined, 50).receivePart(partOf(50))).toBe(true);
      expect(() => new URDecoder(undefined, undefined, 50).receivePart(partOf(51))).toThrow('Invalid Sequence Component');
      expect(new URDecoder(undefined, undefined, 20000).receivePart(partOf(20000))).toBe(true);
    });

    test('refuses a count that is no number', () => {
      expect(() => new URDecoder().receivePart(partOf(5).replace('1-5', '1-x'))).toThrow('Invalid Sequence Component');
    });
  });

  test('refuses a part that declares an array of billions of items', () => {
    const start = Date.now();

    expect(() => new URDecoder().receivePart('ur:bytes/1-2/nyzmzmzmzmadfxvwpswz')).toThrow();
    expect(Date.now() - start).toBeLessThan(500);
  });

  describe('UR Encoder', () => {
    test('encoder test', () => {
      const message = makeMessageUR(256);
      const encoder = new UREncoder(message, 30)
      const parts = [...new Array(20)].map(() => encoder.nextPart())
      const expectedParts = [
        "ur:bytes/1-9/lpadascfadaxcywenbpljkhdcahkadaemejtswhhylkepmykhhtsytsnoyoyaxaedsuttydmmhhpktpmsrjtdkgslpgh",
        "ur:bytes/2-9/lpaoascfadaxcywenbpljkhdcagwdpfnsboxgwlbaawzuefywkdplrsrjynbvygabwjldapfcsgmghhkhstlrdcxaefz",
        "ur:bytes/3-9/lpaxascfadaxcywenbpljkhdcahelbknlkuejnbadmssfhfrdpsbiegecpasvssovlgeykssjykklronvsjksopdzmol",
        "ur:bytes/4-9/lpaaascfadaxcywenbpljkhdcasotkhemthydawydtaxneurlkosgwcekonertkbrlwmplssjtammdplolsbrdzcrtas",
        "ur:bytes/5-9/lpahascfadaxcywenbpljkhdcatbbdfmssrkzmcwnezelennjpfzbgmuktrhtejscktelgfpdlrkfyfwdajldejokbwf",
        "ur:bytes/6-9/lpamascfadaxcywenbpljkhdcackjlhkhybssklbwefectpfnbbectrljectpavyrolkzczcpkmwidmwoxkilghdsowp",
        "ur:bytes/7-9/lpatascfadaxcywenbpljkhdcavszmwnjkwtclrtvaynhpahrtoxmwvwatmedibkaegdosftvandiodagdhthtrlnnhy",
        "ur:bytes/8-9/lpayascfadaxcywenbpljkhdcadmsponkkbbhgsoltjntegepmttmoonftnbuoiyrehfrtsabzsttorodklubbuyaetk",
        "ur:bytes/9-9/lpasascfadaxcywenbpljkhdcajskecpmdckihdyhphfotjojtfmlnwmadspaxrkytbztpbauotbgtgtaeaevtgavtny",
        "ur:bytes/10-9/lpbkascfadaxcywenbpljkhdcahkadaemejtswhhylkepmykhhtsytsnoyoyaxaedsuttydmmhhpktpmsrjtwdkiplzs",
        "ur:bytes/11-9/lpbdascfadaxcywenbpljkhdcahelbknlkuejnbadmssfhfrdpsbiegecpasvssovlgeykssjykklronvsjkvetiiapk",
        "ur:bytes/12-9/lpbnascfadaxcywenbpljkhdcarllaluzmdmgstospeyiefmwejlwtpedamktksrvlcygmzemovovllarodtmtbnptrs",
        "ur:bytes/13-9/lpbtascfadaxcywenbpljkhdcamtkgtpknghchchyketwsvwgwfdhpgmgtylctotzopdrpayoschcmhplffziachrfgd",
        "ur:bytes/14-9/lpbaascfadaxcywenbpljkhdcapazewnvonnvdnsbyleynwtnsjkjndeoldydkbkdslgjkbbkortbelomueekgvstegt",
        "ur:bytes/15-9/lpbsascfadaxcywenbpljkhdcaynmhpddpzmversbdqdfyrehnqzlugmjzmnmtwmrouohtstgsbsahpawkditkckynwt",
        "ur:bytes/16-9/lpbeascfadaxcywenbpljkhdcawygekobamwtlihsnpalnsghenskkiynthdzotsimtojetprsttmukirlrsbtamjtpd",
        "ur:bytes/17-9/lpbyascfadaxcywenbpljkhdcamklgftaxykpewyrtqzhydntpnytyisincxmhtbceaykolduortotiaiaiafhiaoyce",
        "ur:bytes/18-9/lpbgascfadaxcywenbpljkhdcahkadaemejtswhhylkepmykhhtsytsnoyoyaxaedsuttydmmhhpktpmsrjtntwkbkwy",
        "ur:bytes/19-9/lpbwascfadaxcywenbpljkhdcadekicpaajootjzpsdrbalpeywllbdsnbinaerkurspbncxgslgftvtsrjtksplcpeo",
        "ur:bytes/20-9/lpbbascfadaxcywenbpljkhdcayapmrleeleaxpasfrtrdkncffwjyjzgyetdmlewtkpktgllepfrltataztksmhkbot"
      ]

      expect(parts).toEqual(expectedParts);
    });
  });
});
