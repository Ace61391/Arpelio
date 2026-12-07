// A JSON-LD <script>. Every "<" is written as the JSON escape backslash-u003c (a JSON parser still reads "<"),
// so data text can never close the script element. In the JS source that needs a doubled backslash.
export default function JsonLd({ data }) {
  return (
    <script type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
  );
}
